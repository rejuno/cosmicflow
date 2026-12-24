// Roda antes de a página aparecer: aplica o tema salvo, para não piscar claro e depois escuro.
// É um arquivo separado porque a CSP não deixa rodar script escrito dentro do HTML.
try {
  if (localStorage.getItem("theme") === "dark") document.documentElement.classList.add("dark");
} catch {
  // Navegador que bloqueia o localStorage: fica no tema claro
}
