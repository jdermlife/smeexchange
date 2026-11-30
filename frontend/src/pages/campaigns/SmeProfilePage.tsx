import { useMemo, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  FileCheck2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Users,
} from 'lucide-react'

import './SmeProfilePage.css'

type ProfileStep = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12
type Values = Record<string, string>

type Person = {
  id: string
  name: string
  role: string
  photoUrl: string
  biography: string
  experience: string
  ownershipPercentage: string
  beneficialOwner: string
}

type FundAllocation = {
  id: string
  category: string
  amount: string
  percentage: string
  explanation: string
}

type ProfileUpdate = {
  id: string
  date: string
  type: string
  title: string
  details: string
}

type SmeProfileData = {
  step: ProfileStep
  values: Values
  people: Person[]
  fundAllocations: FundAllocation[]
  updates: ProfileUpdate[]
}

type FieldDefinition = {
  key: string
  label: string
  type?: 'date' | 'email' | 'number' | 'select' | 'text' | 'url'
  options?: string[]
  placeholder?: string
  required?: boolean
  wide?: boolean
  help?: string
}

const STORAGE_KEY = 'fms:sme-profile:draft'

const STEPS: Array<{ id: ProfileStep; label: string; description: string }> = [
  { id: 1, label: 'Company Identity', description: 'Registration, legal identity, addresses, licences, and verified online presence.' },
  { id: 2, label: 'Company Overview', description: 'Explain the company, its customers, business model, market, and operating stage.' },
  { id: 3, label: 'Management and Ownership', description: 'Identify leadership, owners, beneficial owners, advisers, and related interests.' },
  { id: 4, label: 'Funding Campaign', description: 'Define the campaign target, timeline, investor threshold, and funding model.' },
  { id: 5, label: 'Use of Funds', description: 'Allocate the amount being raised using both monetary values and percentages.' },
  { id: 6, label: 'Investor Return or Benefit', description: 'Present the applicable equity, debt, or reward terms without implying guaranteed returns.' },
  { id: 7, label: 'Business Performance', description: 'Summarize financial performance, obligations, projections, contracts, and milestones.' },
  { id: 8, label: 'Market and Competitive Position', description: 'Describe the market opportunity, competition, traction, partnerships, and intellectual property.' },
  { id: 9, label: 'Risks', description: 'Give investors prominent, understandable disclosures of material investment risks.' },
  { id: 10, label: 'Verification and Due Diligence', description: 'Record exactly what was checked, by whom, and when.' },
  { id: 11, label: 'Documents', description: 'Track the availability and review status of campaign and due-diligence documents.' },
  { id: 12, label: 'Updates and Questions', description: 'Manage announcements, material changes, investor communication, and post-funding reporting.' },
]

const STEP_REQUIRED_FIELDS: Record<ProfileStep, string[]> = {
  1: ['registeredCompanyName', 'registrationNumber', 'dateEstablished', 'countryOfIncorporation', 'registeredAddress', 'operatingAddress', 'legalEntityType'],
  2: ['companyDescription', 'productsServices', 'problemSolved', 'targetCustomers', 'businessModel', 'primaryIndustry', 'primaryMarket', 'businessStage'],
  3: [],
  4: ['amountBeingRaised', 'minimumFundingTarget', 'maximumFundingTarget', 'campaignOpeningDate', 'campaignClosingDate', 'minimumInvestment', 'fundingType', 'campaignModel'],
  5: [],
  6: ['returnDisclosure'],
  7: ['revenueProfitability', 'assets', 'liabilities', 'existingDebt', 'cashFlowSummary', 'financialInformationBasis', 'currentEmployees'],
  8: ['marketOpportunity', 'targetSegments', 'competitors', 'competitiveAdvantages', 'growthStrategy'],
  9: ['businessOperationalRisks', 'financialLiquidityRisks', 'marketCompetitionRisks', 'investmentLossRisk', 'riskAcknowledgement'],
  10: ['companyIdentityVerification', 'uboVerification', 'kycKybStatus', 'platformDueDiligence', 'lastVerifiedDate', 'verificationExplanation'],
  11: [],
  12: ['investorContactMethod', 'postFundingReportingSchedule'],
}

const IDENTITY_FIELDS: FieldDefinition[] = [
  { key: 'registeredCompanyName', label: 'Registered company name', required: true },
  { key: 'tradingName', label: 'Trading or brand name' },
  { key: 'companyLogoUrl', label: 'Company logo URL', type: 'url', wide: true, help: 'Use a secure HTTPS link to the official company logo.' },
  { key: 'registrationNumber', label: 'Registration number', required: true },
  { key: 'dateEstablished', label: 'Date established', type: 'date', required: true },
  { key: 'countryOfIncorporation', label: 'Country of incorporation', required: true },
  { key: 'registeredAddress', label: 'Registered address', required: true, wide: true },
  { key: 'operatingAddress', label: 'Operating address', required: true, wide: true },
  { key: 'website', label: 'Website', type: 'url' },
  { key: 'verifiedSocialLinks', label: 'Verified social-media links', wide: true, help: 'Enter one verified URL per line.' },
  {
    key: 'legalEntityType',
    label: 'Business structure / legal entity type',
    type: 'select',
    required: true,
    options: ['Sole proprietorship', 'Partnership', 'Corporation', 'One-person corporation', 'Cooperative', 'Limited liability company', 'Nonprofit', 'Other'],
  },
  { key: 'regulatoryLicences', label: 'Regulatory licences', wide: true, help: 'List the licence, issuing authority, number, status, and expiry date. Enter N/A if not applicable.' },
]

const OVERVIEW_FIELDS: FieldDefinition[] = [
  { key: 'companyDescription', label: 'Short company description', required: true, wide: true },
  { key: 'productsServices', label: 'Products or services offered', required: true, wide: true },
  { key: 'problemSolved', label: 'Problem being solved', required: true, wide: true },
  { key: 'targetCustomers', label: 'Target customers', required: true, wide: true },
  { key: 'businessModel', label: 'Business model and sources of revenue', required: true, wide: true },
  { key: 'primaryIndustry', label: 'Primary industry', required: true },
  { key: 'primaryMarket', label: 'Primary market', required: true },
  { key: 'geographicOperations', label: 'Geographic areas of operation', wide: true },
  {
    key: 'businessStage',
    label: 'Current business stage',
    type: 'select',
    required: true,
    options: ['Startup', 'Growth', 'Established', 'Expansion'],
  },
]

const CAMPAIGN_FIELDS: FieldDefinition[] = [
  { key: 'campaignCurrency', label: 'Campaign currency', type: 'select', options: ['PHP', 'USD', 'EUR', 'GBP', 'SGD'], required: true },
  { key: 'amountBeingRaised', label: 'Amount being raised', type: 'number', required: true },
  { key: 'minimumFundingTarget', label: 'Minimum funding target', type: 'number', required: true },
  { key: 'maximumFundingTarget', label: 'Maximum funding target', type: 'number', required: true },
  { key: 'amountAlreadyRaised', label: 'Amount already raised', type: 'number' },
  { key: 'numberOfInvestors', label: 'Number of investors', type: 'number' },
  { key: 'campaignOpeningDate', label: 'Campaign opening date', type: 'date', required: true },
  { key: 'campaignClosingDate', label: 'Campaign closing date', type: 'date', required: true },
  { key: 'minimumInvestment', label: 'Minimum investment amount', type: 'number', required: true },
  {
    key: 'fundingType',
    label: 'Funding type',
    type: 'select',
    required: true,
    options: ['Equity', 'Debt', 'Revenue sharing', 'Reward', 'Donation'],
  },
  {
    key: 'campaignModel',
    label: 'Campaign funding model',
    type: 'select',
    required: true,
    options: ['All-or-nothing', 'Flexible campaign'],
  },
]

const PERFORMANCE_FIELDS: FieldDefinition[] = [
  { key: 'revenueProfitability', label: 'Revenue and profitability summary', required: true, wide: true },
  { key: 'assets', label: 'Total assets', type: 'number', required: true },
  { key: 'liabilities', label: 'Total liabilities', type: 'number', required: true },
  { key: 'existingDebt', label: 'Existing debt', type: 'number', required: true },
  { key: 'historicalFinancialStatements', label: 'Historical financial statements summary / reference', wide: true },
  { key: 'cashFlowSummary', label: 'Cash-flow summary', required: true, wide: true },
  { key: 'financialProjections', label: 'Financial projections and assumptions', wide: true },
  { key: 'majorContractsCustomers', label: 'Major contracts or customers', wide: true },
  { key: 'businessMilestones', label: 'Business milestones achieved', wide: true },
  { key: 'currentEmployees', label: 'Current number of employees', type: 'number', required: true },
  {
    key: 'financialInformationBasis',
    label: 'Financial information basis',
    type: 'select',
    required: true,
    options: ['Audited', 'Independently reviewed', 'Management-prepared', 'Projected'],
  },
  { key: 'financialPeriod', label: 'Financial period covered' },
]

const MARKET_FIELDS: FieldDefinition[] = [
  { key: 'marketOpportunity', label: 'Market size and opportunity', required: true, wide: true },
  { key: 'targetSegments', label: 'Target customer segments', required: true, wide: true },
  { key: 'competitors', label: 'Competitors', required: true, wide: true },
  { key: 'competitiveAdvantages', label: 'Competitive advantages', required: true, wide: true },
  { key: 'growthStrategy', label: 'Growth strategy', required: true, wide: true },
  { key: 'customerTraction', label: 'Customer traction', wide: true },
  { key: 'importantPartnerships', label: 'Important partnerships', wide: true },
  { key: 'intellectualProperty', label: 'Intellectual property, patents, or trademarks', wide: true },
]

const RISK_FIELDS: FieldDefinition[] = [
  { key: 'businessOperationalRisks', label: 'Business and operational risks', required: true, wide: true },
  { key: 'financialLiquidityRisks', label: 'Financial and liquidity risks', required: true, wide: true },
  { key: 'marketCompetitionRisks', label: 'Market and competition risks', required: true, wide: true },
  { key: 'regulatoryRisks', label: 'Regulatory risks', wide: true },
  { key: 'technologyCybersecurityRisks', label: 'Technology or cybersecurity risks', wide: true },
  { key: 'concentrationRisk', label: 'Customer and supplier concentration', wide: true },
  { key: 'keyPersonDependency', label: 'Key-person dependency', wide: true },
  { key: 'investmentLossRisk', label: 'Repayment or investment-loss risk', required: true, wide: true },
  { key: 'illiquidityWarning', label: 'No-guarantee and illiquidity warning', wide: true },
]

const VERIFICATION_FIELDS: FieldDefinition[] = [
  { key: 'companyIdentityVerification', label: 'Company identity verification', type: 'select', required: true, options: ['Not started', 'In progress', 'Verified', 'Exception found'] },
  { key: 'uboVerification', label: 'Directors and beneficial-owner verification', type: 'select', required: true, options: ['Not started', 'In progress', 'Verified', 'Exception found'] },
  { key: 'kycKybStatus', label: 'KYC/KYB status', type: 'select', required: true, options: ['Not started', 'In progress', 'Passed', 'Enhanced due diligence required', 'Failed'] },
  { key: 'licenceVerification', label: 'Regulatory licence verification', type: 'select', options: ['Not applicable', 'Not started', 'In progress', 'Verified', 'Exception found'] },
  { key: 'financialVerification', label: 'Financial-information verification', type: 'select', options: ['Not started', 'Management-prepared only', 'Independently reviewed', 'Audited', 'Exception found'] },
  { key: 'creditAssessment', label: 'Credit assessment', type: 'select', options: ['Not applicable', 'Not started', 'In progress', 'Completed'] },
  { key: 'collateralValuation', label: 'Collateral valuation', type: 'select', options: ['Not applicable', 'Not started', 'In progress', 'Completed', 'Expired'] },
  { key: 'platformDueDiligence', label: 'Platform due-diligence status', type: 'select', required: true, options: ['Not started', 'In progress', 'Completed', 'Additional information required', 'Declined'] },
  { key: 'lastVerifiedDate', label: 'Information last verified', type: 'date', required: true },
  { key: 'verificationExplanation', label: 'What was checked', required: true, wide: true, help: 'Explain the checks completed and any limitations. Do not imply an investment guarantee.' },
]

const DOCUMENTS = [
  'Campaign or investment memorandum',
  'Company registration documents',
  'Financial statements',
  'Business plan or pitch deck',
  'Shareholder information',
  'Investment or loan agreement',
  'Valuation report',
  'Collateral documents',
  'Risk disclosure',
  'Terms of the offer',
  'Latest company updates',
] as const

const initialData: SmeProfileData = {
  step: 1,
  values: {
    campaignCurrency: 'PHP',
    amountAlreadyRaised: '0',
    numberOfInvestors: '0',
    riskAcknowledgement: '',
  },
  people: [],
  fundAllocations: [],
  updates: [],
}

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function loadDraft(): SmeProfileData {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (!saved) return initialData
    const parsed = JSON.parse(saved) as Partial<SmeProfileData>
    return {
      step: parsed.step && parsed.step >= 1 && parsed.step <= 12 ? parsed.step : 1,
      values: parsed.values ?? initialData.values,
      people: parsed.people ?? [],
      fundAllocations: parsed.fundAllocations ?? [],
      updates: parsed.updates ?? [],
    }
  } catch (error) {
    console.error('Unable to load the SME profile draft.', error)
    return initialData
  }
}

function Field({ field, value }: { field: FieldDefinition; value: string }) {
  const className = field.wide ? 'sme-profile-wide-field' : undefined
  const common = {
    name: field.key,
    value,
    required: field.required,
    placeholder: field.placeholder,
  }

  return (
    <label className={className}>
      <span>{field.label}{field.required ? <em>Required</em> : null}</span>
      {field.type === 'select' ? (
        <select {...common}>
          <option value="">Select</option>
          {field.options?.map((option) => <option key={option}>{option}</option>)}
        </select>
      ) : field.wide ? (
        <textarea {...common} rows={4} />
      ) : (
        <input {...common} type={field.type ?? 'text'} min={field.type === 'number' ? '0' : undefined} step={field.type === 'number' ? '0.01' : undefined} />
      )}
      {field.help ? <small>{field.help}</small> : null}
    </label>
  )
}

function FieldGrid({ fields, values }: { fields: FieldDefinition[]; values: Values }) {
  return <div className="sme-profile-field-grid">{fields.map((field) => <Field key={field.key} field={field} value={values[field.key] ?? ''} />)}</div>
}

function StepShell({ step, children }: { step: ProfileStep; children: ReactNode }) {
  const definition = STEPS[step - 1]
  return (
    <section className="sme-profile-step-panel" aria-labelledby={`sme-profile-step-${step}`}>
      <div className="sme-profile-step-heading">
        <span>{String(step).padStart(2, '0')}</span>
        <div>
          <p>Step {step} of 12</p>
          <h2 id={`sme-profile-step-${step}`}>{definition.label}</h2>
          <small>{definition.description}</small>
        </div>
      </div>
      {children}
    </section>
  )
}

export default function SmeProfilePage() {
  const [profile, setProfile] = useState<SmeProfileData>(loadDraft)
  const [status, setStatus] = useState('')
  const formRef = useRef<HTMLFormElement>(null)
  const currentStep = STEPS[profile.step - 1]

  const completion = useMemo(() => {
    const required = Object.values(STEP_REQUIRED_FIELDS).flat()
    const completedRequired = required.filter((key) => profile.values[key]?.trim()).length
    const peopleComplete = profile.people.some((person) => person.name && person.role && person.biography)
    const allocationComplete = profile.fundAllocations.some((allocation) => allocation.category && allocation.amount && allocation.percentage)
    const documentsComplete = DOCUMENTS.some((document) => profile.values[`documentStatus:${document}`])
    const updatesComplete = profile.updates.some((update) => update.title && update.details)
    const earned = completedRequired + Number(peopleComplete) + Number(allocationComplete) + Number(documentsComplete) + Number(updatesComplete)
    return Math.round((earned / (required.length + 4)) * 100)
  }, [profile])

  const allocationTotals = useMemo(() => profile.fundAllocations.reduce(
    (totals, allocation) => ({
      amount: totals.amount + (Number(allocation.amount) || 0),
      percentage: totals.percentage + (Number(allocation.percentage) || 0),
    }),
    { amount: 0, percentage: 0 },
  ), [profile.fundAllocations])

  function handleChange(event: FormEvent<HTMLFormElement>) {
    const target = event.target
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement)) return
    if (!target.name || target.name.startsWith('person:') || target.name.startsWith('allocation:') || target.name.startsWith('update:')) return
    setProfile((current) => ({ ...current, values: { ...current.values, [target.name]: target.value } }))
    setStatus('Unsaved changes')
  }

  function saveDraft(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile))
      setStatus(`SME profile saved ${new Date().toLocaleString()}`)
    } catch (error) {
      console.error('Unable to save the SME profile draft.', error)
      setStatus('The SME profile could not be saved on this device.')
    }
  }

  function goToStep(step: ProfileStep) {
    setProfile((current) => ({ ...current, step }))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function goNext() {
    if (!formRef.current?.reportValidity()) return
    if (profile.step < 12) goToStep((profile.step + 1) as ProfileStep)
  }

  function resetDraft() {
    if (!window.confirm('Clear all SME profile information and delete the saved draft?')) return
    try {
      window.localStorage.removeItem(STORAGE_KEY)
      setProfile(initialData)
      setStatus('SME profile cleared')
    } catch (error) {
      console.error('Unable to clear the SME profile draft.', error)
      setStatus('The saved SME profile could not be cleared.')
    }
  }

  function addPerson() {
    setProfile((current) => ({
      ...current,
      people: [...current.people, {
        id: createId(),
        name: '',
        role: '',
        photoUrl: '',
        biography: '',
        experience: '',
        ownershipPercentage: '',
        beneficialOwner: 'No',
      }],
    }))
  }

  function updatePerson(id: string, key: keyof Person, value: string) {
    setProfile((current) => ({
      ...current,
      people: current.people.map((person) => person.id === id ? { ...person, [key]: value } : person),
    }))
    setStatus('Unsaved changes')
  }

  function addAllocation() {
    setProfile((current) => ({
      ...current,
      fundAllocations: [...current.fundAllocations, {
        id: createId(),
        category: '',
        amount: '',
        percentage: '',
        explanation: '',
      }],
    }))
  }

  function updateAllocation(id: string, key: keyof FundAllocation, value: string) {
    setProfile((current) => ({
      ...current,
      fundAllocations: current.fundAllocations.map((allocation) => allocation.id === id ? { ...allocation, [key]: value } : allocation),
    }))
    setStatus('Unsaved changes')
  }

  function addUpdate() {
    setProfile((current) => ({
      ...current,
      updates: [...current.updates, {
        id: createId(),
        date: new Date().toISOString().slice(0, 10),
        type: 'Campaign update',
        title: '',
        details: '',
      }],
    }))
  }

  function updateProfileUpdate(id: string, key: keyof ProfileUpdate, value: string) {
    setProfile((current) => ({
      ...current,
      updates: current.updates.map((update) => update.id === id ? { ...update, [key]: value } : update),
    }))
    setStatus('Unsaved changes')
  }

  function renderStep() {
    switch (profile.step) {
      case 1:
        return <FieldGrid fields={IDENTITY_FIELDS} values={profile.values} />
      case 2:
        return <FieldGrid fields={OVERVIEW_FIELDS} values={profile.values} />
      case 3:
        return (
          <div className="sme-profile-repeatable">
            <div className="sme-profile-section-action">
              <div><h3>Leadership and ownership records</h3><p>Add founders, directors, executives, advisers, board members, shareholders, and beneficial owners.</p></div>
              <button type="button" onClick={addPerson}><Plus size={16} /> Add person</button>
            </div>
            {profile.people.length === 0 ? <p className="sme-profile-empty">No management or ownership records added.</p> : null}
            {profile.people.map((person, index) => (
              <article className="sme-profile-repeat-card" key={person.id}>
                <div className="sme-profile-repeat-card-heading">
                  <h3>Person {index + 1}</h3>
                  <button type="button" aria-label={`Remove ${person.name || `person ${index + 1}`}`} onClick={() => setProfile((current) => ({ ...current, people: current.people.filter((item) => item.id !== person.id) }))}><Trash2 size={16} /></button>
                </div>
                <div className="sme-profile-field-grid">
                  <label><span>Full name <em>Required</em></span><input name={`person:${person.id}:name`} value={person.name} required onChange={(event) => updatePerson(person.id, 'name', event.target.value)} /></label>
                  <label><span>Role / relationship <em>Required</em></span><select name={`person:${person.id}:role`} value={person.role} required onChange={(event) => updatePerson(person.id, 'role', event.target.value)}><option value="">Select</option><option>Founder</option><option>Director</option><option>Key executive</option><option>Shareholder</option><option>Ultimate beneficial owner</option><option>Board member</option><option>Key adviser</option></select></label>
                  <label className="sme-profile-wide-field"><span>Photograph URL</span><input type="url" name={`person:${person.id}:photoUrl`} value={person.photoUrl} onChange={(event) => updatePerson(person.id, 'photoUrl', event.target.value)} /></label>
                  <label className="sme-profile-wide-field"><span>Short professional biography <em>Required</em></span><textarea rows={3} name={`person:${person.id}:biography`} value={person.biography} required onChange={(event) => updatePerson(person.id, 'biography', event.target.value)} /></label>
                  <label className="sme-profile-wide-field"><span>Relevant experience and qualifications</span><textarea rows={3} name={`person:${person.id}:experience`} value={person.experience} onChange={(event) => updatePerson(person.id, 'experience', event.target.value)} /></label>
                  <label><span>Ownership percentage</span><input type="number" min="0" max="100" name={`person:${person.id}:ownershipPercentage`} value={person.ownershipPercentage} onChange={(event) => updatePerson(person.id, 'ownershipPercentage', event.target.value)} /></label>
                  <label><span>Ultimate beneficial owner</span><select name={`person:${person.id}:beneficialOwner`} value={person.beneficialOwner} onChange={(event) => updatePerson(person.id, 'beneficialOwner', event.target.value)}><option>No</option><option>Yes</option><option>To be confirmed</option></select></label>
                </div>
              </article>
            ))}
            <div className="sme-profile-field-grid">
              <Field field={{ key: 'ownershipStructure', label: 'Shareholding and ownership structure', wide: true, required: true }} value={profile.values.ownershipStructure ?? ''} />
              <Field field={{ key: 'relatedCompanies', label: 'Related companies', wide: true }} value={profile.values.relatedCompanies ?? ''} />
              <Field field={{ key: 'conflictsOfInterest', label: 'Significant conflicts of interest', wide: true }} value={profile.values.conflictsOfInterest ?? ''} />
            </div>
          </div>
        )
      case 4:
        return <FieldGrid fields={CAMPAIGN_FIELDS} values={profile.values} />
      case 5:
        return (
          <div className="sme-profile-repeatable">
            <div className="sme-profile-section-action">
              <div><h3>Funding allocation</h3><p>Amounts should reconcile with the campaign target and percentages should total 100%.</p></div>
              <button type="button" onClick={addAllocation}><Plus size={16} /> Add allocation</button>
            </div>
            <div className={`sme-profile-allocation-summary${Math.abs(allocationTotals.percentage - 100) < .01 ? ' complete' : ''}`}>
              <span>Allocated amount <strong>{allocationTotals.amount.toLocaleString()}</strong></span>
              <span>Total percentage <strong>{allocationTotals.percentage.toFixed(2)}%</strong></span>
            </div>
            {profile.fundAllocations.length === 0 ? <p className="sme-profile-empty">No use-of-funds allocations added.</p> : null}
            {profile.fundAllocations.map((allocation, index) => (
              <article className="sme-profile-repeat-card" key={allocation.id}>
                <div className="sme-profile-repeat-card-heading"><h3>Allocation {index + 1}</h3><button type="button" aria-label={`Remove allocation ${index + 1}`} onClick={() => setProfile((current) => ({ ...current, fundAllocations: current.fundAllocations.filter((item) => item.id !== allocation.id) }))}><Trash2 size={16} /></button></div>
                <div className="sme-profile-field-grid">
                  <label><span>Category <em>Required</em></span><select name={`allocation:${allocation.id}:category`} value={allocation.category} required onChange={(event) => updateAllocation(allocation.id, 'category', event.target.value)}><option value="">Select</option><option>Business expansion</option><option>Equipment or assets</option><option>Inventory</option><option>Product development</option><option>Marketing</option><option>Recruitment</option><option>Working capital</option><option>Refinancing</option><option>Other</option></select></label>
                  <label><span>Amount <em>Required</em></span><input type="number" min="0" step="0.01" name={`allocation:${allocation.id}:amount`} value={allocation.amount} required onChange={(event) => updateAllocation(allocation.id, 'amount', event.target.value)} /></label>
                  <label><span>Percentage <em>Required</em></span><input type="number" min="0" max="100" step="0.01" name={`allocation:${allocation.id}:percentage`} value={allocation.percentage} required onChange={(event) => updateAllocation(allocation.id, 'percentage', event.target.value)} /></label>
                  <label className="sme-profile-wide-field"><span>Purpose and expected outcome</span><textarea rows={3} name={`allocation:${allocation.id}:explanation`} value={allocation.explanation} onChange={(event) => updateAllocation(allocation.id, 'explanation', event.target.value)} /></label>
                </div>
              </article>
            ))}
          </div>
        )
      case 6:
        return renderInvestorReturnFields(profile.values)
      case 7:
        return <FieldGrid fields={PERFORMANCE_FIELDS} values={profile.values} />
      case 8:
        return <FieldGrid fields={MARKET_FIELDS} values={profile.values} />
      case 9:
        return (
          <>
            <div className="sme-profile-risk-notice"><strong>Prominent risk disclosure</strong><p>Describe material risks plainly. Do not hide essential warnings in linked documents or imply that capital or returns are guaranteed.</p></div>
            <FieldGrid fields={RISK_FIELDS} values={profile.values} />
            <label className="sme-profile-confirmation"><input type="checkbox" name="riskAcknowledgement" value="Confirmed" checked={profile.values.riskAcknowledgement === 'Confirmed'} required onChange={(event) => setProfile((current) => ({ ...current, values: { ...current.values, riskAcknowledgement: event.target.checked ? 'Confirmed' : '' } }))} /><span>I confirm these disclosures identify the material risks currently known to the company and include investment-loss and illiquidity warnings.</span></label>
          </>
        )
      case 10:
        return (
          <>
            <div className="sme-profile-verification-notice"><BadgeCheck size={22} /><p><strong>Verification does not guarantee an investment.</strong> A badge must state exactly what was checked and disclose material limitations.</p></div>
            <FieldGrid fields={VERIFICATION_FIELDS} values={profile.values} />
          </>
        )
      case 11:
        return (
          <div className="sme-profile-document-list">
            <div className="sme-profile-document-header"><span>Document</span><span>Status</span><span>Secure reference or URL</span></div>
            {DOCUMENTS.map((document) => (
              <div className="sme-profile-document-row" key={document}>
                <strong><FileCheck2 size={17} />{document}</strong>
                <select name={`documentStatus:${document}`} value={profile.values[`documentStatus:${document}`] ?? ''}><option value="">Select status</option><option>Not provided</option><option>Requested</option><option>Uploaded</option><option>Under review</option><option>Verified</option><option>Expired / replacement required</option><option>Not applicable</option></select>
                <input name={`documentReference:${document}`} value={profile.values[`documentReference:${document}`] ?? ''} placeholder="Document ID or secure URL" />
              </div>
            ))}
          </div>
        )
      case 12:
        return (
          <div className="sme-profile-repeatable">
            <div className="sme-profile-section-action">
              <div><h3>Campaign communications</h3><p>Maintain dated updates, announcements, material changes, and verified responses.</p></div>
              <button type="button" onClick={addUpdate}><Plus size={16} /> Add update</button>
            </div>
            {profile.updates.length === 0 ? <p className="sme-profile-empty">No campaign updates or announcements added.</p> : null}
            {profile.updates.map((update, index) => (
              <article className="sme-profile-repeat-card" key={update.id}>
                <div className="sme-profile-repeat-card-heading"><h3>Communication {index + 1}</h3><button type="button" aria-label={`Remove communication ${index + 1}`} onClick={() => setProfile((current) => ({ ...current, updates: current.updates.filter((item) => item.id !== update.id) }))}><Trash2 size={16} /></button></div>
                <div className="sme-profile-field-grid">
                  <label><span>Date</span><input type="date" name={`update:${update.id}:date`} value={update.date} onChange={(event) => updateProfileUpdate(update.id, 'date', event.target.value)} /></label>
                  <label><span>Type</span><select name={`update:${update.id}:type`} value={update.type} onChange={(event) => updateProfileUpdate(update.id, 'type', event.target.value)}><option>Campaign update</option><option>Company announcement</option><option>Investor question and verified response</option><option>Material change</option></select></label>
                  <label className="sme-profile-wide-field"><span>Title</span><input name={`update:${update.id}:title`} value={update.title} onChange={(event) => updateProfileUpdate(update.id, 'title', event.target.value)} /></label>
                  <label className="sme-profile-wide-field"><span>Details</span><textarea rows={4} name={`update:${update.id}:details`} value={update.details} onChange={(event) => updateProfileUpdate(update.id, 'details', event.target.value)} /></label>
                </div>
              </article>
            ))}
            <div className="sme-profile-field-grid">
              <Field field={{ key: 'postFundingReportingSchedule', label: 'Reporting schedule after funding', required: true, wide: true }} value={profile.values.postFundingReportingSchedule ?? ''} />
              <Field field={{ key: 'investorContactMethod', label: 'Contact or platform-mediated inquiry option', required: true, wide: true }} value={profile.values.investorContactMethod ?? ''} />
              <Field field={{ key: 'investorQuestionPolicy', label: 'Investor question and verified-response policy', wide: true }} value={profile.values.investorQuestionPolicy ?? ''} />
            </div>
          </div>
        )
    }
  }

  return (
    <main className="sme-profile-page">
      <header className="sme-profile-hero">
        <div>
          <span>Business profile / Capital raising readiness</span>
          <h1>SME Profile</h1>
          <p>Build a complete, investor-ready company profile through the same guided sequence used by Build Profile.</p>
        </div>
        <div className="sme-profile-hero-progress">
          <Building2 size={24} />
          <span>Profile completion</span>
          <strong>{completion}%</strong>
          <i><i style={{ width: `${completion}%` }} /></i>
        </div>
      </header>

      <section className="sme-profile-summary" aria-label="SME profile status">
        <article><Users size={20} /><span>Leadership records</span><strong>{profile.people.length}</strong></article>
        <article><FileCheck2 size={20} /><span>Documents tracked</span><strong>{DOCUMENTS.filter((document) => profile.values[`documentStatus:${document}`]).length} / {DOCUMENTS.length}</strong></article>
        <article><CheckCircle2 size={20} /><span>Current step</span><strong>{profile.step} / 12</strong><small>{currentStep.label}</small></article>
      </section>

      <div className="sme-profile-workspace">
        <nav className="sme-profile-step-nav" aria-label="SME Profile steps">
          {STEPS.map((step) => {
            const required = STEP_REQUIRED_FIELDS[step.id]
            const complete = required.length > 0 && required.every((key) => profile.values[key]?.trim())
            return (
              <button key={step.id} type="button" className={`${profile.step === step.id ? 'active' : ''}${complete ? ' complete' : ''}`} onClick={() => goToStep(step.id)}>
                <span>{complete ? <CheckCircle2 size={17} /> : step.id}</span>
                <div><strong>{step.label}</strong><small>{step.description}</small></div>
              </button>
            )
          })}
        </nav>

        <form ref={formRef} className="sme-profile-form" onChange={handleChange} onSubmit={saveDraft}>
          <StepShell step={profile.step}>{renderStep()}</StepShell>
          <footer className="sme-profile-footer">
            <span role="status">{status || 'Draft not yet saved'}</span>
            <button type="button" className="secondary" onClick={resetDraft}><RotateCcw size={16} /> Clear</button>
            <button type="button" className="secondary" disabled={profile.step === 1} onClick={() => goToStep((profile.step - 1) as ProfileStep)}><ArrowLeft size={16} /> Previous</button>
            <button type="submit"><Save size={16} /> Save draft</button>
            <button type="button" disabled={profile.step === 12} onClick={goNext}>Next <ArrowRight size={16} /></button>
          </footer>
        </form>
      </div>
    </main>
  )
}

function renderInvestorReturnFields(values: Values) {
  const fundingType = values.fundingType
  const commonFields: FieldDefinition[] = [
    {
      key: 'returnDisclosure',
      label: 'Expected or projected return disclosure',
      required: true,
      wide: true,
      help: 'State clearly when returns are projected, conditional, or not guaranteed.',
    },
  ]

  const equityFields: FieldDefinition[] = [
    { key: 'sharePrice', label: 'Share price', type: 'number' },
    { key: 'equityOffered', label: 'Percentage of equity offered', type: 'number' },
    { key: 'preMoneyValuation', label: 'Pre-money valuation', type: 'number' },
    { key: 'postMoneyValuation', label: 'Post-money valuation', type: 'number' },
    { key: 'shareTypeRights', label: 'Type and rights of shares', wide: true },
    { key: 'dividendPolicy', label: 'Dividend policy', wide: true },
    { key: 'dilutionRisk', label: 'Dilution risk', wide: true },
    { key: 'exitStrategy', label: 'Possible exit strategy', wide: true },
  ]

  const debtFields: FieldDefinition[] = [
    { key: 'expectedInterestReturn', label: 'Interest or expected return' },
    { key: 'loanTerm', label: 'Loan term' },
    { key: 'repaymentFrequency', label: 'Repayment frequency', type: 'select', options: ['Weekly', 'Monthly', 'Quarterly', 'Semi-annually', 'Annually', 'At maturity'] },
    { key: 'repaymentSchedule', label: 'Repayment schedule', wide: true },
    { key: 'securityCollateral', label: 'Security or collateral', wide: true },
    { key: 'guarantors', label: 'Guarantors', wide: true },
    { key: 'defaultRecovery', label: 'Default and recovery arrangements', wide: true },
    { key: 'earlyRepaymentTerms', label: 'Early-repayment terms', wide: true },
  ]

  const rewardFields: FieldDefinition[] = [
    { key: 'rewardTiers', label: 'Available reward tiers', wide: true },
    { key: 'rewardMinimumContribution', label: 'Minimum contribution for each reward', wide: true },
    { key: 'rewardDeliveryDates', label: 'Expected delivery dates', wide: true },
    { key: 'rewardDeliveryRestrictions', label: 'Delivery restrictions and costs', wide: true },
  ]

  let applicableFields: FieldDefinition[] = []
  if (fundingType === 'Equity') applicableFields = equityFields
  if (fundingType === 'Debt' || fundingType === 'Revenue sharing') applicableFields = debtFields
  if (fundingType === 'Reward') applicableFields = rewardFields

  return (
    <>
      {!fundingType ? <div className="sme-profile-empty">Select the funding type in Step 4 to display the applicable investor return or benefit fields.</div> : null}
      {fundingType === 'Donation' ? <div className="sme-profile-risk-notice"><strong>Donation campaign</strong><p>Describe the social or community benefit clearly. Do not present a financial return.</p></div> : null}
      <FieldGrid fields={[...applicableFields, ...commonFields]} values={values} />
    </>
  )
}
