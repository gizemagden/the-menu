import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { ErrorBanner } from './ErrorBanner';

const meta = {
  component: ErrorBanner,
  tags: ['ai-generated'],
} satisfies Meta<typeof ErrorBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithMessage: Story = {
  args: { message: 'Could not load menu items.' },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent(args.message!);
  },
};

export const Empty: Story = { args: { message: null } };

// Tailwind: rounded-lg border-rose-200 bg-rose-50 text-rose-800 — fails if global CSS did not load.
export const CssCheck: Story = {
  args: { message: 'Something went wrong' },
  play: async ({ canvas }) => {
    const alert = canvas.getByRole('alert');
    await expect(getComputedStyle(alert).color).toBe('oklch(0.455 0.188 13.697)');
  },
};
