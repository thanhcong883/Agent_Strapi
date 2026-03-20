import React from 'react';
import { SingleSelect, SingleSelectOption, Box, Typography, Flex } from '@strapi/design-system';

interface Account {
  id: number;
  account_id: string;
  name: string;
}

interface Props {
  accounts: Account[];
  selectedAccountId: string | null;
  onSelect: (accountId: string | null) => void;
  disabled?: boolean;
}

const BotSelector: React.FC<Props> = ({ accounts, selectedAccountId, onSelect, disabled }) => {
  if (!accounts || accounts.length <= 1) {
    return null;
  }

  return (
    <Box>
      <SingleSelect
        placeholder="Select a Bot"
        value={selectedAccountId || ''}
        onChange={(v: string) => onSelect(v === '' ? null : v)}
        disabled={disabled}
        size="S"
      >
        <SingleSelectOption value="">All Bots</SingleSelectOption>
        {accounts.map((acc) => (
          <SingleSelectOption key={acc.id} value={acc.id.toString()}>
            {acc.name || acc.account_id}
          </SingleSelectOption>
        ))}
      </SingleSelect>
    </Box>
  );
};

export default BotSelector;
