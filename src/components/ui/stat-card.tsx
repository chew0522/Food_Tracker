type StatCardProps = {
  label: string;
  value: string;
  tone: "herb" | "tomato";
};

const toneClasses = {
  herb: "bg-herb text-white",
  tomato: "bg-tomato text-white",
};

export function StatCard({ label, value, tone }: StatCardProps) {
  return (
    <article className={`rounded-lg p-4 shadow-soft ${toneClasses[tone]}`}>
      <p className="text-sm font-semibold opacity-80">{label}</p>
      <p className="mt-3 text-3xl font-bold">{value}</p>
    </article>
  );
}
