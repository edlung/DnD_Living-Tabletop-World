import { useT } from '@ltw/ui';
import { useContext } from 'react';

import { CampaignThemeContext } from '../visual/campaign-themes/index.ts';
import { CheckIcon } from './check-icon.tsx';
import { checkGroups, checkOf } from './checks.ts';
import { IllustratedSelect } from './illustrated-select.tsx';

interface Props {
  readonly id: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
}

export function CheckSelect(props: Props) {
  const t = useT();
  const lighthouse = useContext(CampaignThemeContext) === 'lighthouse';
  const groups = checkGroups(t);
  if (lighthouse && typeof HTMLElement.prototype.showPopover === 'function') {
    return (
      <IllustratedSelect
        {...props}
        groups={groups.map((group) => ({
          label: group.label,
          options: group.options.map((option) => {
            const check = checkOf(option.value);
            return { ...option, icon: check && <CheckIcon check={check} /> };
          }),
        }))}
      />
    );
  }
  return (
    <select
      id={props.id}
      value={props.value}
      onChange={(event) => {
        props.onChange(event.target.value);
      }}
    >
      {groups.map((group) => (
        <optgroup key={group.label} label={group.label}>
          {group.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
