 import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { 
  Users, PieChart, Filter, Search, PlusCircle, Calendar as CalendarIcon,
  Video, PhoneOff, Mic, MicOff, VideoOff, Upload, FileText, PenTool,
  CheckCircle, Clock, Wallet, CreditCard, Send, History, Eye, Bell, X
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { EntrepreneurCard } from '../../components/entrepreneur/EntrepreneurCard';
import { useAuth } from '../../context/AuthContext';
import { Entrepreneur } from '../../types';
import { entrepreneurs } from '../../data/users';
import { getRequestsFromInvestor, sendCollaborationRequest } from '../../data/collaborationRequests';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';

// Types for new features
interface AvailabilitySlot {
  id: string;
  start: Date;
  end: Date;
}

interface MeetingRequest {
  id: string;
  from: string;
  fromName: string;
  to: string;
  toName: string;
  start: Date;
  end: Date;
  status: 'pending' | 'accepted' | 'declined';
  meetingLink?: string;
}

interface Document {
  id: string;
  name: string;
  type: string;
  size: number;
  uploadDate: Date;
  status: 'draft' | 'review' | 'signed';
  url: string;
}

interface Transaction {
  id: string;
  amount: number;
  sender: string;
  receiver: string;
  status: 'completed' | 'pending' | 'failed';
  date: Date;
  type: 'deposit' | 'withdraw' | 'transfer' | 'funding';
}

interface Wallet {
  balance: number;
  currency: string;
}

export const InvestorDashboard: React.FC = () => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIndustries, setSelectedIndustries] = useState<string[]>([]);
  
  // Calendar & Meeting States
  const [showCalendar, setShowCalendar] = useState(false);
  const [availabilitySlots, setAvailabilitySlots] = useState<AvailabilitySlot[]>([]);
  const [meetingRequests, setMeetingRequests] = useState<MeetingRequest[]>([
    {
      id: '1',
      from: user?.id || '',
      fromName: user?.name || 'Investor',
      to: 'ent1',
      toName: 'TechStartup Inc.',
      start: new Date(Date.now() + 86400000 * 2),
      end: new Date(Date.now() + 86400000 * 2 + 3600000),
      status: 'pending'
    },
    {
      id: '2',
      from: user?.id || '',
      fromName: user?.name || 'Investor',
      to: 'ent2',
      toName: 'EcoSolutions',
      start: new Date(Date.now() + 86400000 * 3),
      end: new Date(Date.now() + 86400000 * 3 + 3600000),
      status: 'accepted',
      meetingLink: 'https://meet.example.com/def456'
    }
  ]);
  const [newSlotStart, setNewSlotStart] = useState('');
  const [newSlotEnd, setNewSlotEnd] = useState('');
  const [showMeetingModal, setShowMeetingModal] = useState(false);
  const [selectedEntrepreneur, setSelectedEntrepreneur] = useState<Entrepreneur | null>(null);
  const [meetingStart, setMeetingStart] = useState('');
  const [meetingEnd, setMeetingEnd] = useState('');
  
  // Video Call States
  const [isInCall, setIsInCall] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const [activeMeeting, setActiveMeeting] = useState<MeetingRequest | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  
  // Document Chamber States
  const [documents, setDocuments] = useState<Document[]>([
    {
      id: '1',
      name: 'Term_Sheet_Proposal.pdf',
      type: 'application/pdf',
      size: 1800000,
      uploadDate: new Date(Date.now() - 86400000 * 2),
      status: 'review',
      url: '#'
    },
    {
      id: '2',
      name: 'Investment_Agreement.pdf',
      type: 'application/pdf',
      size: 3200000,
      uploadDate: new Date(Date.now() - 86400000 * 5),
      status: 'draft',
      url: '#'
    }
  ]);
  const [showSignaturePad, setShowSignaturePad] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  
  // Payment States
  const [wallet, setWallet] = useState<Wallet>({ balance: 250000, currency: 'USD' });
  const [transactions, setTransactions] = useState<Transaction[]>([
    {
      id: '1',
      amount: 50000,
      sender: user?.name || 'Investor',
      receiver: 'TechStartup Inc.',
      status: 'completed',
      date: new Date(Date.now() - 86400000 * 3),
      type: 'funding'
    },
    {
      id: '2',
      amount: 100000,
      sender: user?.name || 'Investor',
      receiver: 'EcoSolutions',
      status: 'pending',
      date: new Date(Date.now() - 86400000 * 1),
      type: 'funding'
    }
  ]);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentRecipient, setPaymentRecipient] = useState('');
  const [paymentType, setPaymentType] = useState<'deposit' | 'withdraw' | 'transfer'>('transfer');
  
  // Cleanup media stream on unmount
  useEffect(() => {
    return () => {
      if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [localStream]);
  
  // Get collaboration requests sent by this investor
  const sentRequests = getRequestsFromInvestor(user?.id || '');
  
  // Filter entrepreneurs based on search and industry filters
  const filteredEntrepreneurs = entrepreneurs.filter(entrepreneur => {
    const matchesSearch = searchQuery === '' || 
      entrepreneur.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entrepreneur.startupName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entrepreneur.industry.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entrepreneur.pitchSummary.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesIndustry = selectedIndustries.length === 0 || 
      selectedIndustries.includes(entrepreneur.industry);
    
    return matchesSearch && matchesIndustry;
  });
  
  const industries = Array.from(new Set(entrepreneurs.map(e => e.industry)));
  
  const toggleIndustry = (industry: string) => {
    setSelectedIndustries(prevSelected => 
      prevSelected.includes(industry)
        ? prevSelected.filter(i => i !== industry)
        : [...prevSelected, industry]
    );
  };
  
  // Calendar Functions
  const addAvailabilitySlot = () => {
    if (newSlotStart && newSlotEnd) {
      const newSlot: AvailabilitySlot = {
        id: Date.now().toString(),
        start: new Date(newSlotStart),
        end: new Date(newSlotEnd)
      };
      setAvailabilitySlots([...availabilitySlots, newSlot]);
      setNewSlotStart('');
      setNewSlotEnd('');
    }
  };
  
  const sendMeetingRequest = () => {
    if (selectedEntrepreneur && meetingStart && meetingEnd) {
      const newMeeting: MeetingRequest = {
        id: Date.now().toString(),
        from: user?.id || '',
        fromName: user?.name || 'Investor',
        to: selectedEntrepreneur.id,
        toName: selectedEntrepreneur.startupName,
        start: new Date(meetingStart),
        end: new Date(meetingEnd),
        status: 'pending'
      };
      setMeetingRequests([...meetingRequests, newMeeting]);
      setShowMeetingModal(false);
      setSelectedEntrepreneur(null);
      setMeetingStart('');
      setMeetingEnd('');
      alert('Meeting request sent successfully!');
    }
  };
  
  const handleMeetingRequestResponse = (requestId: string, accept: boolean) => {
    setMeetingRequests(prev => prev.map(req => 
      req.id === requestId 
        ? { ...req, status: accept ? 'accepted' : 'declined', meetingLink: accept ? `https://meet.example.com/${Date.now()}` : undefined }
        : req
    ));
  };
  
  // Video Call Functions
  const startCall = async (meeting: MeetingRequest) => {
    setActiveMeeting(meeting);
    setIsInCall(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setLocalStream(stream);
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      // Mock remote stream
      if (remoteVideoRef.current) {
        const mockStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        remoteVideoRef.current.srcObject = mockStream;
      }
    } catch (err) {
      console.error('Error accessing media devices:', err);
      alert('Could not access camera or microphone');
    }
  };
  
  const endCall = () => {
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
      setLocalStream(null);
    }
    if (remoteVideoRef.current && remoteVideoRef.current.srcObject) {
      (remoteVideoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
    setIsInCall(false);
    setActiveMeeting(null);
    setIsMuted(false);
    setIsVideoOff(false);
  };
  
  const toggleMute = () => {
    if (localStream) {
      const audioTracks = localStream.getAudioTracks();
      audioTracks.forEach(track => track.enabled = isMuted);
      setIsMuted(!isMuted);
    }
  };
  
  const toggleVideo = () => {
    if (localStream) {
      const videoTracks = localStream.getVideoTracks();
      videoTracks.forEach(track => track.enabled = isVideoOff);
      setIsVideoOff(!isVideoOff);
    }
  };
  
  // Document Functions
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const newDoc: Document = {
        id: Date.now().toString(),
        name: file.name,
        type: file.type,
        size: file.size,
        uploadDate: new Date(),
        status: 'draft',
        url: URL.createObjectURL(file)
      };
      setDocuments([...documents, newDoc]);
      alert('Document uploaded successfully!');
    }
  };
  
  const openSignaturePad = (doc: Document) => {
    setSelectedDocument(doc);
    setShowSignaturePad(true);
    setTimeout(() => {
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 2;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
        }
      }
    }, 100);
  };
  
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.beginPath();
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        const x = (e.clientX - rect.left) * scaleX;
        const y = (e.clientY - rect.top) * scaleY;
        ctx.moveTo(x, y);
      }
    }
  };
  
  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        const x = (e.clientX - rect.left) * scaleX;
        const y = (e.clientY - rect.top) * scaleY;
        ctx.lineTo(x, y);
        ctx.stroke();
      }
    }
  };
  
  const stopDrawing = () => {
    setIsDrawing(false);
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) ctx.beginPath();
    }
  };
  
  const saveSignature = () => {
    if (canvasRef.current && selectedDocument) {
      const signatureData = canvasRef.current.toDataURL();
      setDocuments(prev => prev.map(doc => 
        doc.id === selectedDocument.id 
          ? { ...doc, status: 'signed' }
          : doc
      ));
      setShowSignaturePad(false);
      setSelectedDocument(null);
      alert('Document signed successfully!');
    }
  };
  
  const clearSignature = () => {
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        ctx.beginPath();
      }
    }
  };
  
  // Payment Functions
  const processPayment = () => {
    const amount = parseFloat(paymentAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Please enter a valid amount');
      return;
    }
    
    let newBalance = wallet.balance;
    let newTransaction: Transaction | null = null;
    
    if (paymentType === 'deposit') {
      newBalance += amount;
      newTransaction = {
        id: Date.now().toString(),
        amount,
        sender: 'Bank Account',
        receiver: user?.name || 'Investor',
        status: 'completed',
        date: new Date(),
        type: 'deposit'
      };
    } else if (paymentType === 'withdraw') {
      if (amount > wallet.balance) {
        alert('Insufficient balance');
        return;
      }
      newBalance -= amount;
      newTransaction = {
        id: Date.now().toString(),
        amount,
        sender: user?.name || 'Investor',
        receiver: 'Bank Account',
        status: 'completed',
        date: new Date(),
        type: 'withdraw'
      };
    } else if (paymentType === 'transfer') {
      if (amount > wallet.balance) {
        alert('Insufficient balance');
        return;
      }
      if (!paymentRecipient) {
        alert('Please enter recipient name');
        return;
      }
      newBalance -= amount;
      newTransaction = {
        id: Date.now().toString(),
        amount,
        sender: user?.name || 'Investor',
        receiver: paymentRecipient,
        status: 'completed',
        date: new Date(),
        type: 'transfer'
      };
    }
    
    if (newTransaction) {
      setWallet({ ...wallet, balance: newBalance });
      setTransactions([newTransaction, ...transactions]);
      alert(`Transaction of $${amount} completed successfully!`);
    }
    
    setShowPaymentModal(false);
    setPaymentAmount('');
    setPaymentRecipient('');
  };
  
  const sendFunding = (entrepreneur: Entrepreneur) => {
    const amount = prompt('Enter funding amount in USD:', '10000');
    if (amount) {
      const numAmount = parseFloat(amount);
      if (isNaN(numAmount) || numAmount <= 0) {
        alert('Please enter a valid amount');
        return;
      }
      if (numAmount > wallet.balance) {
        alert('Insufficient balance');
        return;
      }
      
      const newTransaction: Transaction = {
        id: Date.now().toString(),
        amount: numAmount,
        sender: user?.name || 'Investor',
        receiver: entrepreneur.startupName,
        status: 'completed',
        date: new Date(),
        type: 'funding'
      };
      
      setWallet({ ...wallet, balance: wallet.balance - numAmount });
      setTransactions([newTransaction, ...transactions]);
      alert(`$${numAmount} sent to ${entrepreneur.startupName} successfully!`);
    }
  };
  
  if (!user) return null;
  
  const pendingMeetings = meetingRequests.filter(req => req.status === 'pending');
  const confirmedMeetings = meetingRequests.filter(req => req.status === 'accepted');
  
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Discover Startups</h1>
          <p className="text-gray-600">Find and connect with promising entrepreneurs</p>
        </div>
        
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setShowCalendar(!showCalendar)}
            leftIcon={<CalendarIcon size={18} />}
          >
            {showCalendar ? 'Hide Schedule' : 'Show Schedule'}
          </Button>
          <Link to="/entrepreneurs">
            <Button leftIcon={<PlusCircle size={18} />}>
              View All Startups
            </Button>
          </Link>
        </div>
      </div>
      
      {/* Stats summary with wallet balance */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-primary-50 border border-primary-100">
          <CardBody>
            <div className="flex items-center">
              <div className="p-3 bg-primary-100 rounded-full mr-4">
                <Users size={20} className="text-primary-700" />
              </div>
              <div>
                <p className="text-sm font-medium text-primary-700">Total Startups</p>
                <h3 className="text-2xl font-semibold text-primary-900">{entrepreneurs.length}</h3>
              </div>
            </div>
          </CardBody>
        </Card>
        
        <Card className="bg-secondary-50 border border-secondary-100">
          <CardBody>
            <div className="flex items-center">
              <div className="p-3 bg-secondary-100 rounded-full mr-4">
                <PieChart size={20} className="text-secondary-700" />
              </div>
              <div>
                <p className="text-sm font-medium text-secondary-700">Industries</p>
                <h3 className="text-2xl font-semibold text-secondary-900">{industries.length}</h3>
              </div>
            </div>
          </CardBody>
        </Card>
        
        <Card className="bg-accent-50 border border-accent-100">
          <CardBody>
            <div className="flex items-center">
              <div className="p-3 bg-accent-100 rounded-full mr-4">
                <Users size={20} className="text-accent-700" />
              </div>
              <div>
                <p className="text-sm font-medium text-accent-700">Connections</p>
                <h3 className="text-2xl font-semibold text-accent-900">
                  {sentRequests.filter(req => req.status === 'accepted').length}
                </h3>
              </div>
            </div>
          </CardBody>
        </Card>
        
        {/* Wallet Balance Card */}
        <Card className="bg-gradient-to-r from-yellow-50 to-amber-50 border border-yellow-200">
          <CardBody>
            <div className="flex items-center">
              <div className="p-3 bg-yellow-100 rounded-full mr-4">
                <Wallet size={20} className="text-yellow-700" />
              </div>
              <div>
                <p className="text-sm font-medium text-yellow-700">Wallet Balance</p>
                <h3 className="text-2xl font-semibold text-yellow-900">
                  {wallet.currency} {wallet.balance.toLocaleString()}
                </h3>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>
      
      {/* Filters and search */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="w-full md:w-2/3">
          <Input
            placeholder="Search startups, industries, or keywords..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            fullWidth
            startAdornment={<Search size={18} />}
          />
        </div>
        
        <div className="w-full md:w-1/3">
          <div className="flex items-center gap-2 flex-wrap">
            <Filter size={18} className="text-gray-500 flex-shrink-0" />
            <span className="text-sm font-medium text-gray-700">Filter by:</span>
            
            <div className="flex flex-wrap gap-2">
              {industries.map(industry => (
                <Badge
                  key={industry}
                  variant={selectedIndustries.includes(industry) ? 'primary' : 'gray'}
                  className="cursor-pointer"
                  onClick={() => toggleIndustry(industry)}
                >
                  {industry}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </div>
      
      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Entrepreneurs Grid */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <h2 className="text-lg font-medium text-gray-900">Featured Startups</h2>
            </CardHeader>
            <CardBody>
              {filteredEntrepreneurs.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {filteredEntrepreneurs.map(entrepreneur => (
                    <div key={entrepreneur.id} className="flex flex-col">
                      <EntrepreneurCard entrepreneur={entrepreneur} />
                      <div className="mt-3 flex gap-2">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => {
                            setSelectedEntrepreneur(entrepreneur);
                            setShowMeetingModal(true);
                          }}
                        >
                          <CalendarIcon size={14} className="mr-1" /> Request Meeting
                        </Button>
                        <Button 
                          size="sm"
                          onClick={() => sendFunding(entrepreneur)}
                        >
                          <CreditCard size={14} className="mr-1" /> Send Funding
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-600">No startups match your filters</p>
                  <Button 
                    variant="outline" 
                    className="mt-4"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedIndustries([]);
                    }}
                  >
                    Clear filters
                  </Button>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
        
        {/* Right Column - Calendar, Video, Documents, Payments */}
        <div className="space-y-6">
          {/* Calendar Section */}
          {showCalendar && (
            <Card>
              <CardHeader className="flex justify-between items-center">
                <h2 className="text-lg font-medium text-gray-900">Schedule & Meetings</h2>
                <Button variant="ghost" size="sm" onClick={() => setShowCalendar(false)}>
                  <X size={16} />
                </Button>
              </CardHeader>
              <CardBody>
                <div className="space-y-4">
                  <div className="react-calendar-wrapper">
                    <Calendar onChange={(value) => console.log(value)} value={new Date()} />
                  </div>
                  
                  <div className="border-t pt-4">
                    <h3 className="font-medium mb-3">Add Availability Slot</h3>
                    <div className="grid grid-cols-2 gap-2 mb-3">
                      <input
                        type="datetime-local"
                        value={newSlotStart}
                        onChange={(e) => setNewSlotStart(e.target.value)}
                        className="px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                      <input
                        type="datetime-local"
                        value={newSlotEnd}
                        onChange={(e) => setNewSlotEnd(e.target.value)}
                        className="px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    <Button size="sm" onClick={addAvailabilitySlot}>Add Slot</Button>
                    
                    {availabilitySlots.length > 0 && (
                      <div className="mt-4">
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Your Availability Slots</h4>
                        <div className="space-y-1 max-h-32 overflow-y-auto">
                          {availabilitySlots.map(slot => (
                            <div key={slot.id} className="text-xs text-gray-600 bg-gray-50 p-2 rounded">
                              {slot.start.toLocaleString()} - {slot.end.toLocaleTimeString()}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {/* Meeting Requests */}
                  <div className="border-t pt-4">
                    <h3 className="font-medium mb-3">Pending Meeting Requests</h3>
                    {pendingMeetings.length > 0 ? (
                      <div className="space-y-2">
                        {pendingMeetings.map(meeting => (
                          <div key={meeting.id} className="bg-yellow-50 p-3 rounded-md">
                            <p className="text-sm font-medium">To: {meeting.toName}</p>
                            <p className="text-xs text-gray-600 mt-1">
                              {meeting.start.toLocaleString()}
                            </p>
                            <div className="flex gap-2 mt-2">
                              <Button size="sm" onClick={() => handleMeetingRequestResponse(meeting.id, true)}>Accept</Button>
                              <Button size="sm" variant="outline" onClick={() => handleMeetingRequestResponse(meeting.id, false)}>Decline</Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">No pending meeting requests</p>
                    )}
                    
                    <h3 className="font-medium mb-3 mt-4">Confirmed Meetings</h3>
                    {confirmedMeetings.length > 0 ? (
                      <div className="space-y-2">
                        {confirmedMeetings.map(meeting => (
                          <div key={meeting.id} className="bg-green-50 p-3 rounded-md">
                            <p className="text-sm font-medium">With: {meeting.toName}</p>
                            <p className="text-xs text-gray-600 mt-1">
                              {meeting.start.toLocaleString()}
                            </p>
                            <Button size="sm" className="mt-2" onClick={() => startCall(meeting)}>
                              <Video size={14} className="mr-1" /> Join Call
                            </Button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">No confirmed meetings</p>
                    )}
                  </div>
                </div>
              </CardBody>
            </Card>
          )}
          
          {/* Video Call Interface */}
          <Card>
            <CardHeader>
              <h2 className="text-lg font-medium text-gray-900">Video Call</h2>
            </CardHeader>
            <CardBody>
              {isInCall ? (
                <div className="space-y-3">
                  <div className="relative bg-gray-900 rounded-lg overflow-hidden aspect-video">
                    <video 
                      ref={remoteVideoRef} 
                      className="w-full h-full object-cover" 
                      autoPlay 
                      playsInline 
                    />
                    <video 
                      ref={localVideoRef} 
                      className="absolute bottom-3 right-3 w-24 h-18 rounded-lg border-2 border-white object-cover shadow-lg" 
                      autoPlay 
                      playsInline 
                      muted 
                    />
                  </div>
                  <div className="flex justify-center gap-3">
                    <Button 
                      size="sm" 
                      variant={isMuted ? "secondary" : "primary"} 
                      onClick={toggleMute}
                      className="rounded-full w-10 h-10 p-0"
                    >
                      {isMuted ? <MicOff size={18} /> : <Mic size={18} />}
                    </Button>
                    <Button 
                      size="sm" 
                      variant={isVideoOff ? "secondary" : "primary"} 
                      onClick={toggleVideo}
                      className="rounded-full w-10 h-10 p-0"
                    >
                      {isVideoOff ? <VideoOff size={18} /> : <Video size={18} />}
                    </Button>
                    <Button 
                      size="sm" 
                      variant="danger" 
                      onClick={endCall}
                      className="rounded-full w-10 h-10 p-0"
                    >
                      <PhoneOff size={18} />
                    </Button>
                  </div>
                  <p className="text-center text-sm text-gray-600">
                    In call with {activeMeeting?.toName}
                  </p>
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
                    <Video size={28} className="text-gray-500" />
                  </div>
                  <p className="text-gray-600">Join a meeting from your confirmed meetings</p>
                </div>
              )}
            </CardBody>
          </Card>
          
          {/* Document Chamber */}
          <Card>
            <CardHeader className="flex justify-between items-center">
              <h2 className="text-lg font-medium text-gray-900">Document Chamber</h2>
              <label className="cursor-pointer">
                <Button variant="outline" size="sm" as="span">
                  <Upload size={14} className="mr-1" /> Upload
                </Button>
                <input 
                  type="file" 
                  className="hidden" 
                  onChange={handleFileUpload} 
                  accept=".pdf,.doc,.docx,.txt" 
                />
              </label>
            </CardHeader>
            <CardBody>
              {documents.length > 0 ? (
                <div className="space-y-3">
                  {documents.map(doc => (
                    <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <FileText size={18} className="text-primary-600 flex-shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium truncate">{doc.name}</p>
                          <p className="text-xs text-gray-500">
                            {(doc.size / 1024 / 1024).toFixed(2)} MB • {doc.uploadDate.toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Badge variant={
                          doc.status === 'signed' ? 'success' : 
                          doc.status === 'review' ? 'warning' : 'secondary'
                        }>
                          {doc.status === 'signed' && <CheckCircle size={12} className="mr-1" />}
                          {doc.status === 'review' && <Clock size={12} className="mr-1" />}
                          {doc.status.charAt(0).toUpperCase() + doc.status.slice(1)}
                        </Badge>
                        <Button size="sm" variant="ghost" onClick={() => window.open(doc.url, '_blank')}>
                          <Eye size={14} />
                        </Button>
                        {doc.status !== 'signed' && (
                          <Button size="sm" variant="ghost" onClick={() => openSignaturePad(doc)}>
                            <PenTool size={14} />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <FileText size={32} className="mx-auto text-gray-400 mb-2" />
                  <p className="text-gray-500">No documents uploaded</p>
                </div>
              )}
            </CardBody>
          </Card>
          
          {/* Payment Section */}
          <Card>
            <CardHeader className="flex justify-between items-center">
              <h2 className="text-lg font-medium text-gray-900">Payments</h2>
              <Button size="sm" variant="outline" onClick={() => setShowPaymentModal(true)}>
                <CreditCard size={14} className="mr-1" /> New Transaction
              </Button>
            </CardHeader>
            <CardBody>
              <div className="grid grid-cols-3 gap-2 mb-4">
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={() => {
                    setPaymentType('deposit');
                    setShowPaymentModal(true);
                  }}
                >
                  Deposit
                </Button>
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={() => {
                    setPaymentType('withdraw');
                    setShowPaymentModal(true);
                  }}
                >
                  Withdraw
                </Button>
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={() => {
                    setPaymentType('transfer');
                    setShowPaymentModal(true);
                  }}
                >
                  Transfer
                </Button>
              </div>
              
              <div className="border-t pt-3">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-gray-700">Recent Transactions</h3>
                  <History size={14} className="text-gray-400" />
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {transactions.length > 0 ? (
                    transactions.slice(0, 5).map(tx => (
                      <div key={tx.id} className="flex justify-between items-center p-2 bg-gray-50 rounded-lg">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium capitalize">{tx.type}</p>
                          <p className="text-xs text-gray-500 truncate">{tx.receiver}</p>
                        </div>
                        <div className="text-right flex-shrink-0 ml-2">
                          <p className={`text-sm font-semibold ${tx.sender === user.name ? 'text-red-600' : 'text-green-600'}`}>
                            {tx.sender === user.name ? '-' : '+'}${tx.amount.toLocaleString()}
                          </p>
                          <Badge variant={tx.status === 'completed' ? 'success' : 'warning'} className="text-xs">
                            {tx.status}
                          </Badge>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-center text-gray-500 py-4">No transactions yet</p>
                  )}
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
      
      {/* Meeting Request Modal */}
      {showMeetingModal && selectedEntrepreneur && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Request Meeting with {selectedEntrepreneur.startupName}</h3>
              <button 
                onClick={() => setShowMeetingModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
                <input
                  type="datetime-local"
                  className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                  value={meetingStart}
                  onChange={(e) => setMeetingStart(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
                <input
                  type="datetime-local"
                  className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                  value={meetingEnd}
                  onChange={(e) => setMeetingEnd(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <Button variant="outline" onClick={() => setShowMeetingModal(false)}>Cancel</Button>
                <Button onClick={sendMeetingRequest}>Send Request</Button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Signature Pad Modal */}
      {showSignaturePad && selectedDocument && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Sign Document: {selectedDocument.name}</h3>
              <button 
                onClick={() => setShowSignaturePad(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>
            <div className="space-y-4">
              <div className="border rounded-md p-2 bg-gray-50">
                <canvas 
                  ref={canvasRef}
                  width={500}
                  height={200}
                  className="border rounded-md w-full bg-white cursor-crosshair"
                  style={{ touchAction: 'none' }}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                />
              </div>
              <p className="text-xs text-gray-500 text-center">Draw your signature above</p>
              <div className="flex justify-between gap-3">
                <Button variant="outline" onClick={clearSignature}>Clear</Button>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setShowSignaturePad(false)}>Cancel</Button>
                  <Button onClick={saveSignature}>Sign Document</Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">
                {paymentType === 'deposit' ? 'Deposit Funds' : 
                 paymentType === 'withdraw' ? 'Withdraw Funds' : 'Send Money'}
              </h3>
              <button 
                onClick={() => setShowPaymentModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>
            <div className="space-y-4">
              {paymentType === 'transfer' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Recipient Name</label>
                  <input
                    type="text"
                    placeholder="Enter recipient name"
                    className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                    value={paymentRecipient}
                    onChange={(e) => setPaymentRecipient(e.target.value)}
                  />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount (USD)</label>
                <input
                  type="number"
                  placeholder="Enter amount"
                  className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <Button variant="outline" onClick={() => setShowPaymentModal(false)}>Cancel</Button>
                <Button onClick={processPayment}>
                  {paymentType === 'deposit' ? 'Deposit' : 
                   paymentType === 'withdraw' ? 'Withdraw' : 'Send'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Add global styles for calendar */}
      <style>{`
        .react-calendar {
          width: 100%;
          border: none;
          font-family: inherit;
        }
        .react-calendar__tile {
          padding: 0.75em 0.5em;
        }
        .react-calendar__tile--active {
          background: #3b82f6 !important;
          color: white;
        }
        .react-calendar__navigation button:enabled:hover,
        .react-calendar__navigation button:enabled:focus {
          background-color: #f3f4f6;
        }
      `}</style>
    </div>
  );
};