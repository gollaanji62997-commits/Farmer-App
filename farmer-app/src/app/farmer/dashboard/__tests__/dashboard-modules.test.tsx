import { render, screen, waitFor } from '@testing-library/react'
import LeafDiseaseDiagnostic from '@/components/modules/LeafDiseaseDiagnostic'
import TransportPooling from '@/components/modules/TransportPooling'
import MandiMarketDashboard from '@/components/modules/MandiMarketDashboard'
import VoiceWeatherGuard from '@/components/modules/VoiceWeatherGuard'

describe('Dashboard modules', () => {
  it('renders AI Crop Doctor', () => {
    render(<LeafDiseaseDiagnostic />)
    expect(screen.getByText('AI Crop Doctor')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /start disease scan/i })).toBeInTheDocument()
  })

  it('renders Transport Pooling with mock routes', async () => {
    render(<TransportPooling />)
    expect(screen.getByText('Farmer Transport Pooling')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText('Kurnool → Hyderabad')).toBeInTheDocument())
  })

  it('renders Mandi Market Dashboard with filters', () => {
    render(<MandiMarketDashboard />)
    expect(screen.getByText('Live Mandi Rates & Low Stock')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /tomato/i })).toBeInTheDocument()
  })

  it('renders Voice & Weather Guard', () => {
    render(<VoiceWeatherGuard />)
    expect(screen.getByText('Multilingual Voice & Weather Guard')).toBeInTheDocument()
    expect(screen.getByText("రామేష్, టమోటా ధర ఎంత?")).toBeInTheDocument()
  })
})
