import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import MenuMaker from './MenuMaker';

const meta = {
  component: MenuMaker,
  tags: ['ai-generated'],
} satisfies Meta<typeof MenuMaker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('grilled salmon')).toBeVisible();
    await expect(canvas.getByText('3 itemes')).toBeVisible();
  },
};

export const EditingItem: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click((await canvas.findAllByRole('button', { name: 'Edit' }))[0]);
    await expect(canvas.getByRole('heading', { name: 'Edit item' })).toBeVisible();
    await expect(canvas.getByLabelText('Name')).toHaveValue('tomato soup');
  },
};
