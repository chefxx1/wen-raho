import { useRef, useState } from 'react'
import { useApp } from '@/app/AppContext'
import { MAX_BACKUP_BYTES, MIN_DEFAULT_RATE } from '@/config'
import { toCsv } from '@/domain/csv'
import { emptyState } from '@/domain/emptyState'
import { formatCash, isValidRate, parseNumber } from '@/domain/money'
import { walletOf } from '@/domain/transactions'
import type { Currency, Settings } from '@/domain/types'
import { rateInput } from '@/features/transactions/details'
import { fromBackup, toBackup } from '@/storage/backup'
import { ButtonRow, ErrorText, NumberInput, Row, Segmented, Switch } from '@/ui/fields'
import { Sheet } from '@/ui/Sheet'

export function SettingsSheet({ onClosed }: { onClosed: () => void }) {
  const app = useApp()
  const { state, update, open, say, platform, setDisplay, finnhubKey, setFinnhubKey, today } = app
  const { settings } = state
  const set = (patch: Partial<Settings>) => update((s) => ({ ...s, settings: { ...s.settings, ...patch } }))
  const [rate, setRate] = useState(rateInput(settings.rate))
  const [key, setKey] = useState(finnhubKey)
  const [error, setError] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const rateValue = parseNumber(rate, 2)

  const save = async (name: string, type: string, text: string, done: string) => {
    try {
      if (await platform.saveFile(name, type, text)) say(done)
    } catch {
      say('The file could not be saved.')
    }
  }
  const restore = async (chosen: File | undefined) => {
    if (!chosen) return
    setError('')
    try {
      if (chosen.size > MAX_BACKUP_BYTES) throw new Error('This file is too large.')
      const next = fromBackup(await chosen.text())
      open({
        name: 'confirm',
        title: 'Restore this backup?',
        message: `It contains ${next.transactions.length} transactions and ${next.holdings.length} investments, and replaces everything in the app now.`,
        action: 'Replace my data',
        onConfirm: () => {
          app.updateWithUndo('Backup restored', () => next)
          setDisplay(next.settings.currency)
          setRate(rateInput(next.settings.rate))
        },
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'This file could not be read.')
    }
  }

  return (
    <Sheet title="Settings" closeLabel="Done" tall onClosed={onClosed}>
      <h3>Currency</h3>
      <div className="group">
        <div className="row">
          <span className="row-label">Default currency</span>
          <Segmented<Currency>
            label="Default currency"
            value={settings.currency}
            options={[
              { value: 'USD', label: 'USD' },
              { value: 'LBP', label: 'LBP' },
            ]}
            onChange={(currency) => {
              set({ currency })
              setDisplay(currency)
            }}
          />
        </div>
        <Row label="Default exchange rate" hint="LBP for 1 USD">
          <NumberInput
            label="Default exchange rate, LBP for 1 USD"
            decimals={2}
            value={rate}
            onChange={(text) => {
              setRate(text)
              const value = parseNumber(text, 2)
              if (isValidRate(value) && value >= MIN_DEFAULT_RATE) set({ rate: value })
            }}
          />
        </Row>
      </div>
      {!(isValidRate(rateValue) && rateValue >= MIN_DEFAULT_RATE) && (
        <ErrorText>
          Enter at least {rateInput(MIN_DEFAULT_RATE)}. Still using {rateInput(settings.rate)}.
        </ErrorText>
      )}
      <p className="hint">Saved transactions keep their own rate.</p>

      <h3>Cash</h3>
      <div className="group">
        <ButtonRow label="Adjust cash" value={formatCash(walletOf(state))} onClick={() => open({ name: 'cash' })} />
        <ButtonRow
          label="Starting cash"
          value={formatCash(state.opening)}
          onClick={() => open({ name: 'cash', opening: true })}
        />
        <Switch
          label="Include investments in balance"
          checked={settings.includeInvestments}
          onChange={(includeInvestments) => set({ includeInvestments })}
        />
      </div>

      <h3>Organise</h3>
      <div className="group">
        <ButtonRow label="Categories" onClick={() => open({ name: 'categories' })} />
        <ButtonRow label="Budgets" onClick={() => open({ name: 'budget' })} />
      </div>

      <h3>Appearance</h3>
      <Segmented
        label="Appearance"
        value={settings.theme}
        options={[
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
          { value: 'auto', label: 'Automatic' },
        ]}
        onChange={(theme) => set({ theme })}
      />

      <h3>Stock prices</h3>
      <div className="group">
        <Row label="Finnhub key">
          <input
            type="password"
            autoComplete="off"
            spellCheck={false}
            maxLength={80}
            value={key}
            placeholder="Optional"
            onChange={(e) => setKey(e.target.value.trim())}
            onBlur={() => {
              if (key === finnhubKey) return
              setFinnhubKey(key)
              say(key ? 'Key saved on this device' : 'Key removed')
            }}
          />
        </Row>
      </div>
      <p className="hint">
        Metals and crypto need no key. For US stocks and ETFs, create a free personal key at{' '}
        <a href="https://finnhub.io/register" target="_blank" rel="noreferrer">
          finnhub.io
        </a>
        . It stays on this device, is sent only to Finnhub, and is left out of backups.
      </p>

      <h3>Your data</h3>
      <div className="group">
        <ButtonRow
          label="Export transactions (CSV)"
          onClick={() =>
            void save(`wen-raho-${today}.csv`, 'text/csv', toCsv(state, state.transactions), 'CSV exported')
          }
        />
        <ButtonRow
          label="Back up everything"
          onClick={() =>
            void save(`wen-raho-backup-${today}.json`, 'application/json', toBackup(state), 'Backup saved')
          }
        />
        <ButtonRow label="Restore a backup" onClick={() => file.current?.click()} />
        <ButtonRow
          label="Reset all data"
          tone="red"
          onClick={() =>
            open({
              name: 'confirm',
              title: 'Reset all data?',
              message:
                'This deletes every transaction, investment, budget, category and setting on this device. Back up first if you may want them again.',
              action: 'Delete everything',
              onConfirm: () => {
                update(() => emptyState())
                setFinnhubKey('')
                setKey('')
                setRate(rateInput(emptyState().settings.rate))
                setDisplay('USD')
                say('All data deleted')
              },
            })
          }
        />
      </div>
      <input
        ref={file}
        type="file"
        accept="application/json,.json"
        hidden
        aria-label="Backup file"
        onChange={(e) => {
          void restore(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <ErrorText>{error}</ErrorText>
      <p className="hint">{platform.storageNote}</p>

      {platform.showInstall && (
        <>
          <h3>Install on iPhone</h3>
          <p className="hint">
            Open this page in Safari, tap Share, then Add to Home Screen. The app then opens full screen and works
            offline. Data added in Safari does not move to the installed app, so install first or use a backup.
          </p>
        </>
      )}
      <p className="about">
        Wen Raho?{' '}
        <span lang="ar" dir="rtl">
          وين راحوا؟
        </span>
        <small>Version {__APP_VERSION__}</small>
      </p>
    </Sheet>
  )
}
