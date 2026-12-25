// @vitest-environment node
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LICENSED_FILES } from "../src/content/licensedPhotos.ts";
import { downloadLicensedPhotos } from "./licensed-photos.ts";

const PHOTO = "RIFF0000WEBPfoto";
let directory: string;

beforeEach(async () => {
  directory = await mkdtemp(path.join(tmpdir(), "fotos-"));
});
afterEach(async () => {
  vi.restoreAllMocks();
  await rm(directory, { recursive: true });
});

describe("Fotos que não ficam no Git", () => {
  it("baixa todas uma vez e, na segunda, usa as que já estão na pasta", async () => {
    const request = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response(PHOTO));

    expect(await downloadLicensedPhotos(directory)).toEqual([]);
    expect(await downloadLicensedPhotos(directory)).toEqual([]);

    expect(request).toHaveBeenCalledTimes(LICENSED_FILES.length);
    expect(await readFile(path.join(directory, "mini/glamping.webp"), "utf8")).toBe(PHOTO);
  });

  it("se a demonstração sair do ar, usa a cópia do próprio site", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (address) => {
      if (String(address).includes("trilha-celeste")) throw new Error("fora do ar");
      return new Response(PHOTO);
    });

    expect(await downloadLicensedPhotos(directory)).toEqual([]);
  });

  it("não guarda página de erro como se fosse foto, e diz o que faltou", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response("<html>ops</html>"));

    expect(await downloadLicensedPhotos(directory)).toEqual(LICENSED_FILES);
  });

  it("sem internet, avisa em vez de quebrar", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("sem internet"));

    expect(await downloadLicensedPhotos(directory)).toEqual(LICENSED_FILES);
  });
});
