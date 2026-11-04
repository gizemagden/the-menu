import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import Login from './Login';

const meta = {
  component: Login,
  tags: ['ai-generated'],
} satisfies Meta<typeof Login>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const FilledForm: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Email'), 'chef@example.com');
    await userEvent.type(canvas.getByLabelText('Password'), 'secret123');
    await expect(canvas.getByLabelText('Email')).toHaveValue('chef@example.com');
    await expect(canvas.getByRole('button', { name: /log in/i })).toBeEnabled();
  },
};
