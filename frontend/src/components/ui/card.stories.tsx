import type { Meta, StoryObj } from '@storybook/react'
import { Card, CardHeader, CardTitle, CardContent } from './card'

const meta = {
  title: 'UI/Card',
  component: Card,
} satisfies Meta<typeof Card>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Card className="w-[300px]">
      <CardHeader>
        <CardTitle>Apostas</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-text-muted text-sm">Nenhuma aposta ainda</p>
      </CardContent>
    </Card>
  ),
}
