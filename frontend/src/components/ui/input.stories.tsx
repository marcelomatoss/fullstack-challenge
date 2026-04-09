import type { Meta, StoryObj } from '@storybook/react'
import { Input } from './input'

const meta = {
  title: 'UI/Input',
  component: Input,
} satisfies Meta<typeof Input>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {},
}

export const WithPlaceholder: Story = {
  args: { placeholder: 'Digite o valor...' },
}

export const Disabled: Story = {
  args: { placeholder: 'Desabilitado', disabled: true },
}

export const NumberType: Story = {
  args: { type: 'number', placeholder: '0.00' },
}
