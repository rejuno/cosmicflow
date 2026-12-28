/*
 * CLIENTE DO APOD (Astronomy Picture of the Day)
 * Só sabe buscar o APOD de uma data: não tem cache nem regra de negócio.
 *
 * Fonte: science.nasa.gov. Em 2026 a NASA migrou o APOD para esse site (WordPress)
 * e a API antiga (api.nasa.gov/planetary/apod) passou a responder 503 ou um texto
 * genérico. Usamos a API JSON que todo WordPress expõe em /wp-json.
 * O resto do backend recebe o mesmo formato de antes:
 * { date, title, explanation, url, media_type }.
 */
import { errorMessage } from "./errors.ts";
import { ONE_DAY } from "./time.ts";
import { log } from "./log.ts";

export interface Apod {
  date: string;
  title: string;
  explanation: string;
  url?: string; // alguns dias não têm mídia
  media_type: "image" | "video";
}

// Só a parte do post do WordPress que usamos
interface WordPressPost {
  date: string;
  slug?: string;
  title?: { rendered?: string };
  content?: { rendered?: string };
}

export const FIRST_APOD = "1995-06-16"; // primeiro APOD da história

const WP_API = "https://science.nasa.gov/wp-json/wp/v2/image-article";
const TIMEOUT_MS = 15000;

// Data no fuso da NASA (horário de Nova York), no formato AAAA-MM-DD
export function nasaDate(daysAgo = 0): string {
  const d = new Date(Date.now() - daysAgo * ONE_DAY);
  return d.toLocaleDateString("en-CA", { timeZone: "America/New_York" });
}

// Formato AAAA-MM-DD, data que existe no calendário e entre o primeiro APOD e hoje
export function isValidApodDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;

  // O JavaScript "conserta" datas impossíveis (2024-02-30 vira 2024-03-01)
  // e recusa outras (mês 13). A data só existe se voltar igual.
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    return false;
  }

  return date >= FIRST_APOD && date <= nasaDate(0);
}

// Dia anterior, em AAAA-MM-DD (o filtro "after" do WordPress não inclui o próprio instante)
function previousDay(date: string): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) - ONE_DAY).toISOString().slice(0, 10);
}

// Troca códigos HTML (&#8217; &amp; &nbsp;...) pelos caracteres de verdade
function decodeEntities(html: string): string {
  return html
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

// Só estas tags separam palavras. As outras (link, negrito) ficam no meio do texto: "<a>horizon</a>s"
const LINE_TAGS = /<\/?(?:br|p|div|li|ul|ol|h[1-6]|center)\b[^>]*>/gi;

// HTML → texto simples, sem tags e sem espaços sobrando
function htmlToText(html: string): string {
  return decodeEntities(html.replace(LINE_TAGS, " ").replace(/<[^>]+>/g, ""))
    .replace(/\s+/g, " ")
    .replace(/\s+([.,;:!?)])/g, "$1")
    .replace(/\(\s+/g, "(")
    .trim();
}

// Transforma um post do WordPress no formato que o backend usa. null se faltar o essencial.
export function parseApodPost(post: WordPressPost): Apod | null {
  const html = post.content?.rendered ?? "";

  // O texto do APOD vem depois de "Explanation:" e termina na primeira linha em branco
  // (depois dela vêm extras como "Tomorrow's picture" e links de cobertura)
  const start = html.indexOf("Explanation:");
  if (start === -1) return null;
  let body = html.slice(start + "Explanation:".length);
  const end = body.search(/<br\s*\/?>\s*<br\s*\/?>|Tomorrow(&#8217;|'|’)s picture|<\/p>/i);
  if (end !== -1) body = body.slice(0, end);
  const explanation = htmlToText(body);
  if (!explanation) return null;

  // Vídeo (YouTube/Vimeo num iframe, ou .mp4 numa tag <source>) ou imagem
  const video =
    html.match(/<iframe[^>]+src="([^"]+)"/i) ?? html.match(/<source[^>]+src="([^"]+)"/i);
  const image = html.match(/<img[^>]+src="([^"]+)"/i);
  const mediaUrl = (video ?? image)?.[1];

  // "APOD: 2010 March 3 – The International Space Station from Above" → só o título
  const title = htmlToText(post.title?.rendered ?? "").replace(/^APOD:\s.*?\s[–-]\s/, "");

  return {
    date: post.date.slice(0, 10),
    title,
    explanation,
    url: mediaUrl ? decodeEntities(mediaUrl) : undefined,
    media_type: video ? "video" : "image",
  };
}

// Busca o APOD de uma data (AAAA-MM-DD). Devolve os dados ou null se falhar
export async function fetchApod(date: string): Promise<Apod | null> {
  // search=apod: o mesmo dia tem outras matérias, inclusive ocultas, que ocupam
  // lugar na página. per_page=20 garante que o APOD caiba no resultado.
  const params = new URLSearchParams({
    search: "apod",
    after: `${previousDay(date)}T23:59:59`,
    before: `${date}T23:59:59`,
    per_page: "20",
    _fields: "date,slug,title,content",
  });

  try {
    const response = await fetch(`${WP_API}?${params}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      log.error(`science.nasa.gov respondeu ${response.status} para ${date}`);
      return null;
    }

    const posts = (await response.json()) as WordPressPost[];
    const post = posts.find((p) => p.slug?.startsWith("apod-") && p.date?.startsWith(date));
    if (!post) {
      log.error(`APOD de ${date} não encontrado no science.nasa.gov`);
      return null;
    }

    const apod = parseApodPost(post);
    if (!apod) log.error(`APOD de ${date} veio num formato desconhecido`);
    return apod;
  } catch (err) {
    log.error(`Falha ao buscar o APOD de ${date}: ${errorMessage(err)}`);
    return null;
  }
}
