import { SaveButton } from '@/ui/SaveButton'
import { Sheet } from '@/ui/Sheet'

export function ConfirmSheet({
  title,
  message,
  action,
  onConfirm,
  onClosed,
}: {
  title: string
  message: string
  action: string
  onConfirm: () => void
  onClosed: () => void
}) {
  return (
    <Sheet
      title={title}
      onClosed={onClosed}
      footer={
        <SaveButton
          tone="red"
          label={action}
          onSave={(close) => {
            onConfirm()
            close()
          }}
        />
      }
    >
      <p className="message">{message}</p>
    </Sheet>
  )
}
