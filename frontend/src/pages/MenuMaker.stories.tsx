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
    await expect(canvas.getByText('3 items in 3 categories')).toBeVisible();
  },
};

export const EditingItem: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Edit tomato soup' }));
    await expect(await canvas.findByRole('heading', { name: 'Edit item' })).toBeVisible();
    await expect(canvas.getByLabelText(/^Name/)).toHaveValue('tomato soup');
  },
};
