import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OtpInput } from '../components/auth';
import { Quiz } from '../pages/AiAssistant';

function OtpHarness() {
  const [v, setV] = useState('');
  return <><OtpInput value={v} onChange={setV} /><output>{v}</output></>;
}

describe('OtpInput', () => {
  it('fills all six boxes when a code is pasted', async () => {
    render(<OtpHarness />);
    await userEvent.click(screen.getByLabelText('Digit 1'));
    await userEvent.paste('123456');
    expect(screen.getByRole('status', { hidden: true })).toHaveTextContent('123456');
    expect(screen.getByLabelText('Digit 6')).toHaveValue('6');
  });
  it('ignores letters and moves to the next box when typing', async () => {
    render(<OtpHarness />);
    await userEvent.type(screen.getByLabelText('Digit 1'), 'a4');
    expect(screen.getByLabelText('Digit 1')).toHaveValue('4');
    expect(screen.getByLabelText('Digit 2')).toHaveFocus();
  });
});

const questions = [
  { question: 'What is 2+2?', options: [{ key: 'A', text: '3' }, { key: 'B', text: '4' }], correct_key: 'B', explanation: 'Basic sum.' },
  { question: 'Capital of France?', options: [{ key: 'A', text: 'Paris' }, { key: 'B', text: 'Rome' }], correct_key: 'A', explanation: 'Paris.' },
];

describe('Quiz', () => {
  it('locks the answer, explains it, and scores at the end', async () => {
    render(<Quiz questions={questions} />);
    expect(screen.getByRole('button', { name: /next question/i })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: /A\s*3/ })); // wrong
    expect(screen.getByText(/Basic sum/)).toBeInTheDocument();
    expect(screen.getByText('Correct')).toBeInTheDocument();
    expect(screen.getByText('Your answer')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /B\s*4/ })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: /next question/i }));
    await userEvent.click(screen.getByRole('button', { name: /A\s*Paris/ })); // right
    expect(screen.getByRole('status')).toHaveTextContent('You scored 1 out of 2');
  });
});
