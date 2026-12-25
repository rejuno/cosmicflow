/* Da reserva até a noite: quatro estrelas ligadas por uma linha. */
const STEPS = [
  { title: "Escolha a noite", text: "Compare a nota do céu, a Lua e as vagas de cada data." },
  {
    title: "Reserve sem pagar",
    text: "A vaga fica no seu nome. O pagamento é só no dia.",
  },
  {
    title: "A gente cuida do céu",
    text: "Se a previsão piorar, avisamos e oferecemos outra data.",
  },
  { title: "Venha ver estrelas", text: "Traga um casaco. O resto está com a gente." },
];

export default function Steps() {
  return (
    <section className="booking-steps">
      <div className="wrap">
        <h2 className="section-title">
          Da reserva <em>até a noite</em>
        </h2>
        <ol data-reveal-group>
          {STEPS.map(({ title, text }) => (
            <li key={title}>
              <i aria-hidden="true" />
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
