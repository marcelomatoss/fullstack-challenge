import type { Meta, StoryObj } from '@storybook/react'
import { Badge } from './badge'

const meta = {
  title: 'UI/Badge',
  component: Badge,
  argTypes: {
    variant: { control: 'select', options: ['default', 'danger', 'warning', 'muted'] },
  },
} satisfies Meta<typeof Badge>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = { args: { children: '2.50x' } }
export const Danger: Story = { args: { children: 'Perdeu', variant: 'danger' } }
export const Warning: Story = { args: { children: '1.85x', variant: 'warning' } }
export const Muted: Story = { args: { children: 'Ativa', variant: 'muted' } }
