import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { AuthLayout } from './AuthLayout';

const meta = {
  component: AuthLayout,
  tags: ['ai-generated'],
  args: {
    title: 'Welcome back',
    subtitle: 'Log in to manage your restaurant menu.',
    children: <p>Form goes here</p>,
  },
} satisfies Meta<typeof AuthLayout>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole('heading', { name: args.title })).toBeVisible();
    await expect(canvas.getByText(args.subtitle)).toBeVisible();
  },
};

export const Signup: Story = {
  args: {
    title: 'Create your account',
    subtitle: 'Start a workspace and add your first items in minutes.',
  },
};
