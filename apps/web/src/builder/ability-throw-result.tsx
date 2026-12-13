import { countAbilityDice, type AbilityDice } from '@ltw/contracts';
import { useT } from '@ltw/ui';

export function ThrowResult({ faces }: { readonly faces: AbilityDice }) {
  const t = useT();
  const { dropped, total } = countAbilityDice(faces);
  return (
    <div className="ability-result">
      <div className="ability-equation" aria-hidden="true">
        {faces.map((value, index) =>
          index === dropped ? <del key={index}>{value}</del> : <span key={index}>{value}</span>,
        )}
        <b>=</b>
        <strong>{total}</strong>
      </div>
      <span className="visually-hidden">{faces.join(', ')}. </span>
      <span>{t('Discarded {low}. Total {total}.', { low: faces[dropped] ?? 1, total })}</span>
    </div>
  );
}
