import type { Meta, StoryObj } from '@storybook/react'
import { Button } from './button'
import { Zap } from 'lucide-react'

const meta = {
  title: 'UI/Button',
  component: Button,
  argTypes: {
    variant: { control: 'select', options: ['default', 'danger', 'warning', 'ghost', 'outline'] },
    size: { control: 'select', options: ['sm', 'default', 'lg', 'xl'] },
  },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = { args: { children: 'Apostar', variant: 'default' } }
export const Danger: Story = { args: { children: 'CRASHED!', variant: 'danger' } }
export const Warning: Story = { args: { children: 'Cash Out R$25.00', variant: 'warning', size: 'xl' } }
export const Ghost: Story = { args: { children: '1/2', variant: 'ghost', size: 'sm' } }
export const Outline: Story = { args: { children: 'R$10.00', variant: 'outline', size: 'sm' } }
export const WithIcon: Story = {
  render: () => (
    <Button size="xl">
      <Zap className="w-5 h-5" /> APOSTAR
    </Button>
  ),
}
export const Disabled: Story = { args: { children: 'Apostar', disabled: true } }
