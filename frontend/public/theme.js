// Roda antes de a página aparecer: aplica o tema salvo, para não piscar claro e depois escuro.
// É um arquivo separado porque a CSP não deixa rodar script escrito dentro do HTML.
try {
  if (localStorage.getItem("theme") === "dark") document.documentElement.classList.add("dark");
} catch {
  // Navegador que bloqueia o localStorage: fica no tema claro
}

// Primeira visita à Trilha Celeste: liga a abertura (components/agency/Intro.tsx) antes de a página
// aparecer. Nas próximas visitas, ela não aparece mais.
try {
  // O CosmicDay não tem abertura. Em entrar e criar conta, ela apareceria depois, no meio do caminho
  const hasIntro = !/^\/(cosmicday|entrar|criar-conta)/.test(location.pathname);
  if (hasIntro && !localStorage.getItem("trilha-intro")) {
    localStorage.setItem("trilha-intro", "seen");
    document.documentElement.classList.add("first-visit");
  }
} catch {
  // Sem localStorage não dá para saber se é a primeira vez: a página abre direto
}

// As fontes da Trilha Celeste. Um arquivo de estilo no HTML segura a primeira tela até chegar.
// Ligado daqui, ele não segura: o texto aparece na hora e troca de letra quando a fonte chega.
const fonts = document.createElement("link");
fonts.rel = "stylesheet";
fonts.href =
  "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,500;1,600&family=Manrope:wght@400;500;600;700&display=swap";
document.head.append(fonts);
