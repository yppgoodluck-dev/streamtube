import { Routes,Route } from 'react-router-dom'
import { Layout } from './components/Layout'
import Home from './pages/Home'
import Collection from './pages/Collection'
import { Watch,Channel } from './pages/Detail'
import { AuthProvider } from './context/AuthContext'
import UploadPage from './pages/Upload'
import LegalPage from './pages/Legal'
export default function App(){return <AuthProvider><Layout><Routes><Route path="/" element={<Home/>}/><Route path="/search" element={<Home/>}/><Route path="/watch/:id" element={<Watch/>}/><Route path="/channel/:name" element={<Channel/>}/><Route path="/shorts" element={<Collection/>}/><Route path="/subscriptions" element={<Collection/>}/><Route path="/history" element={<Collection/>}/><Route path="/watch-later" element={<Collection/>}/><Route path="/liked" element={<Collection/>}/><Route path="/upload" element={<UploadPage/>}/><Route path="/terms" element={<LegalPage page="terms"/>}/><Route path="/privacy" element={<LegalPage page="privacy"/>}/><Route path="/copyright" element={<LegalPage page="copyright"/>}/><Route path="/about" element={<LegalPage page="about"/>}/><Route path="/press" element={<LegalPage page="press"/>}/><Route path="/contact" element={<LegalPage page="contact"/>}/></Routes></Layout></AuthProvider>}

