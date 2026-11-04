import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import Signup from './Signup';

const meta = {
  component: Signup,
  tags: ['ai-generated'],
} satisfies Meta<typeof Signup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const FilledForm: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Username'), 'chef');
    await userEvent.type(canvas.getByLabelText('Email'), 'chef@example.com');
    await userEvent.type(canvas.getByLabelText('Password'), 'secret123');
    await expect(canvas.getByLabelText('Username')).toHaveValue('chef');
  },
};
