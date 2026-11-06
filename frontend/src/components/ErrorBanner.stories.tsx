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

// Uses the bg-danger-soft token (#FCE8E6 in light mode) — fails if global CSS did not load.
export const CssCheck: Story = {
  args: { message: 'Something went wrong' },
  play: async ({ canvas }) => {
    const alert = canvas.getByRole('alert');
    await expect(getComputedStyle(alert).backgroundColor).toBe('rgb(252, 232, 230)');
  },
};
