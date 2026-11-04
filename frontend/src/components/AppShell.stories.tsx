import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { AppShell } from './AppShell';

const meta = {
  component: AppShell,
  tags: ['ai-generated'],
} satisfies Meta<typeof AppShell>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SignedIn: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('chef@example.com')).toBeVisible();
    await expect(canvas.getByRole('button', { name: /log out/i })).toBeEnabled();
  },
};
