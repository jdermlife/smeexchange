import { useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  BadgeCheck,
  Building2,
  CalendarDays,
  CircleDollarSign,
  Eye,
  Image,
  MapPin,
  RotateCcw,
  Save,
  ShieldAlert,
  Target,
} from 'lucide-react'

import './CampaignBuilderPage.css'

const STORAGE_KEY = 'fms:campaign-builder:draft'

type CampaignValues = {
  companyName: string
  logoUrl: string
  description: string
  industry: string
  city: string
  country: string
  fundingType: string
  currency: string
  targetAmount: string
  amountRaised: string
  investorCount: string
  minimumInvestment: string
  campaignEndDate: string
  investorOffer: string
  riskLevel: string
  riskExplanation: string
  verificationStatus: string
}

const initialValues: CampaignValues = {
  companyName: '',
  logoUrl: '',
  description: '',
  industry: '',
  city: '',
  country: '',
  fundingType: '',
  currency: 'PHP',
  targetAmount: '',
  amountRaised: '0',
  investorCount: '0',
  minimumInvestment: '',
  campaignEndDate: '',
  investorOffer: '',
  riskLevel: '',
  riskExplanation: '',
  verificationStatus: 'Not yet verified',
}

const requiredFields: Array<keyof CampaignValues> = [
  'companyName',
  'description',
  'industry',
  'country',
  'fundingType',
  'currency',
  'targetAmount',
  'minimumInvestment',
  'campaignEndDate',
  'investorOffer',
  'riskLevel',
  'riskExplanation',
  'verificationStatus',
]

function loadDraft(): CampaignValues {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (!saved) return initialValues
    return { ...initialValues, ...(JSON.parse(saved) as Partial<CampaignValues>) }
  } catch (error) {
    console.error('Unable to load the campaign draft.', error)
    return initialValues
  }
}

function formatMoney(value: string, currency: string) {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return `${currency} 0`

  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount)
  } catch {
    return `${currency} ${amount.toLocaleString()}`
  }
}

function getDaysRemaining(endDate: string) {
  if (!endDate) return 0
  const end = new Date(`${endDate}T23:59:59`)
  if (Number.isNaN(end.getTime())) return 0
  return Math.max(0, Math.ceil((end.getTime() - Date.now()) / 86_400_000))
}

function Section({
  number,
  title,
  description,
  children,
}: {
  number: string
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section className="campaign-form-section">
      <div className="campaign-section-heading">
        <span>{number}</span>
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </div>
      {children}
    </section>
  )
}

export default function CampaignBuilderPage() {
  const [values, setValues] = useState<CampaignValues>(loadDraft)
  const [status, setStatus] = useState('')

  const metrics = useMemo(() => {
    const target = Number(values.targetAmount)
    const raised = Number(values.amountRaised)
    const fundedPercentage = target > 0 && Number.isFinite(raised)
      ? Math.min(100, Math.max(0, Math.round((raised / target) * 100)))
      : 0
    const completed = requiredFields.filter((field) => values[field].trim()).length

    return {
      completionPercentage: Math.round((completed / requiredFields.length) * 100),
      daysRemaining: getDaysRemaining(values.campaignEndDate),
      fundedPercentage,
    }
  }, [values])

  function handleChange(event: FormEvent<HTMLFormElement>) {
    const target = event.target
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement)) return
    if (!target.name) return

    setValues((current) => ({ ...current, [target.name]: target.value }))
    setStatus('Unsaved changes')
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(values))
      setStatus(`Draft saved ${new Date().toLocaleString()}`)
    } catch (error) {
      console.error('Unable to save the campaign draft.', error)
      setStatus('The campaign draft could not be saved on this device.')
    }
  }

  function handleReset() {
    if (!window.confirm('Clear all campaign information and delete the saved draft?')) return
    try {
      window.localStorage.removeItem(STORAGE_KEY)
      setValues(initialValues)
      setStatus('Campaign draft cleared')
    } catch (error) {
      console.error('Unable to clear the campaign draft.', error)
      setStatus('The saved campaign draft could not be cleared.')
    }
  }

  const location = [values.city, values.country].filter(Boolean).join(', ')
  const isVerified = values.verificationStatus === 'Platform verified'

  return (
    <main className="campaign-builder-page">
      <header className="campaign-builder-hero">
        <div>
          <span>Capital raising / Public campaign</span>
          <h1>Campaign card builder</h1>
          <p>Complete the minimum information investors need before a campaign card can be reviewed for publication.</p>
        </div>
        <button
          type="button"
          onClick={() => document.getElementById('campaign-preview')?.scrollIntoView({ behavior: 'smooth' })}
          aria-label={`Campaign information ${metrics.completionPercentage}% complete`}
        >
          <Eye size={22} aria-hidden="true" />
          <span>Required information</span>
          <strong>{metrics.completionPercentage}%</strong>
          <i aria-hidden="true"><i style={{ width: `${metrics.completionPercentage}%` }} /></i>
        </button>
      </header>

      <div className="campaign-builder-layout">
        <form className="campaign-builder-form" onChange={handleChange} onSubmit={handleSave}>
          <Section number="01" title="Company identity" description="Identify the company and explain its business in one clear sentence.">
            <div className="campaign-field-grid">
              <label>
                Company name <em>Required</em>
                <input name="companyName" value={values.companyName} required maxLength={100} placeholder="Example Manufacturing Inc." />
              </label>
              <label>
                Industry <em>Required</em>
                <input name="industry" value={values.industry} required maxLength={80} placeholder="Manufacturing" />
              </label>
              <label>
                City
                <input name="city" value={values.city} maxLength={80} placeholder="Makati City" />
              </label>
              <label>
                Country <em>Required</em>
                <input name="country" value={values.country} required maxLength={80} placeholder="Philippines" />
              </label>
              <label className="campaign-wide-field">
                Company logo URL
                <span>Use a secure HTTPS image URL. A company initial is shown when no logo is supplied.</span>
                <input name="logoUrl" value={values.logoUrl} type="url" placeholder="https://example.com/company-logo.png" />
              </label>
              <label className="campaign-wide-field">
                One-sentence business description <em>Required</em>
                <textarea name="description" value={values.description} required rows={3} maxLength={180} placeholder="Describe what the company does, whom it serves, and the value it provides." />
                <span>{values.description.length}/180 characters</span>
              </label>
            </div>
          </Section>

          <Section number="02" title="Funding request" description="State the offer, target, progress, deadline, and minimum participation amount.">
            <div className="campaign-field-grid">
              <label>
                Funding type <em>Required</em>
                <select name="fundingType" value={values.fundingType} required>
                  <option value="">Select funding type</option>
                  <option>Equity</option>
                  <option>Debt / business loan</option>
                  <option>Revenue sharing</option>
                  <option>Reward</option>
                  <option>Donation</option>
                </select>
              </label>
              <label>
                Currency <em>Required</em>
                <select name="currency" value={values.currency} required>
                  <option value="PHP">PHP - Philippine peso</option>
                  <option value="USD">USD - US dollar</option>
                  <option value="EUR">EUR - Euro</option>
                  <option value="GBP">GBP - Pound sterling</option>
                  <option value="SGD">SGD - Singapore dollar</option>
                </select>
              </label>
              <label>
                Target amount <em>Required</em>
                <input name="targetAmount" value={values.targetAmount} required type="number" min="1" step="0.01" placeholder="5000000" />
              </label>
              <label>
                Amount raised
                <input name="amountRaised" value={values.amountRaised} type="number" min="0" step="0.01" />
              </label>
              <label>
                Number of investors
                <input name="investorCount" value={values.investorCount} type="number" min="0" step="1" />
              </label>
              <label>
                Minimum investment <em>Required</em>
                <input name="minimumInvestment" value={values.minimumInvestment} required type="number" min="1" step="0.01" placeholder="10000" />
              </label>
              <label>
                Campaign closing date <em>Required</em>
                <input name="campaignEndDate" value={values.campaignEndDate} required type="date" />
              </label>
              <label className="campaign-wide-field">
                Investor return or equity offered <em>Required</em>
                <span>Examples: 12% annual interest, 8% equity offered, or a specific reward.</span>
                <input name="investorOffer" value={values.investorOffer} required maxLength={120} placeholder="12% annual interest over 24 months" />
              </label>
            </div>
          </Section>

          <Section number="03" title="Risk and verification" description="Use plain language and never imply that verification guarantees an investment.">
            <div className="campaign-field-grid">
              <label>
                Risk level <em>Required</em>
                <select name="riskLevel" value={values.riskLevel} required>
                  <option value="">Select risk level</option>
                  <option>Lower</option>
                  <option>Moderate</option>
                  <option>Higher</option>
                  <option>Not yet assessed</option>
                </select>
              </label>
              <label>
                Verification status <em>Required</em>
                <select name="verificationStatus" value={values.verificationStatus} required>
                  <option>Not yet verified</option>
                  <option>Verification in progress</option>
                  <option>Platform verified</option>
                </select>
              </label>
              <label className="campaign-wide-field">
                Risk explanation <em>Required</em>
                <textarea name="riskExplanation" value={values.riskExplanation} required rows={4} maxLength={300} placeholder="Summarize the main reasons behind the risk level and tell investors where to read the full risk disclosure." />
                <span>{values.riskExplanation.length}/300 characters</span>
              </label>
            </div>
          </Section>

          <div className="campaign-form-actions">
            <span role="status">{status || 'Draft not yet saved'}</span>
            <button type="button" className="secondary" onClick={handleReset}><RotateCcw size={17} /> Clear</button>
            <button type="submit"><Save size={17} /> Save draft</button>
          </div>
        </form>

        <aside className="campaign-preview-panel" id="campaign-preview" aria-labelledby="campaign-preview-title">
          <div className="campaign-preview-heading">
            <span><Eye size={17} /> Live preview</span>
            <p>This is how the minimum information may appear on the public campaign listing.</p>
          </div>

          <article className="public-campaign-card">
            <div className="campaign-card-cover">
              {values.logoUrl ? (
                <img src={values.logoUrl} alt={`${values.companyName || 'Company'} logo`} />
              ) : (
                <span aria-label="Company logo placeholder">
                  {values.companyName ? values.companyName.charAt(0).toUpperCase() : <Image size={30} />}
                </span>
              )}
              <div>
                <small>{values.fundingType || 'Funding type'}</small>
                <h2 id="campaign-preview-title">{values.companyName || 'Company name'}</h2>
                <p><Building2 size={14} /> {values.industry || 'Industry'} <i>•</i> <MapPin size={14} /> {location || 'Location'}</p>
              </div>
            </div>

            <p className="campaign-card-description">{values.description || 'A concise description of the company and the value it provides will appear here.'}</p>

            <div className="campaign-card-progress">
              <div><strong>{formatMoney(values.amountRaised, values.currency)}</strong><span>raised of {formatMoney(values.targetAmount, values.currency)}</span></div>
              <strong>{metrics.fundedPercentage}%</strong>
              <div className="campaign-progress-track"><span style={{ width: `${metrics.fundedPercentage}%` }} /></div>
            </div>

            <dl className="campaign-card-stats">
              <div><dt><CalendarDays size={15} /> Days left</dt><dd>{metrics.daysRemaining}</dd></div>
              <div><dt><CircleDollarSign size={15} /> Minimum</dt><dd>{formatMoney(values.minimumInvestment, values.currency)}</dd></div>
              <div><dt><Target size={15} /> Investor offer</dt><dd>{values.investorOffer || 'Not provided'}</dd></div>
              <div><dt><Building2 size={15} /> Investors</dt><dd>{Number(values.investorCount || 0).toLocaleString()}</dd></div>
            </dl>

            <div className="campaign-card-badges">
              <span className={`risk-${values.riskLevel.toLowerCase().replace(/\s+/g, '-') || 'unrated'}`}>
                <ShieldAlert size={15} /> {values.riskLevel || 'Risk not rated'}
              </span>
              <span className={isVerified ? 'verified' : ''}>
                <BadgeCheck size={15} /> {values.verificationStatus}
              </span>
            </div>

            <p className="campaign-risk-copy">
              <strong>Risk summary:</strong> {values.riskExplanation || 'The company must provide a plain-language risk explanation before review.'}
            </p>
            <p className="campaign-card-disclaimer">Investing involves risk, including possible loss of capital. Platform verification is not an investment guarantee or recommendation.</p>
          </article>
        </aside>
      </div>
    </main>
  )
}
