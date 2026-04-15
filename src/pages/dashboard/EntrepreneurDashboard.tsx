 import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { 
  Users, Bell, Calendar as CalendarIcon, TrendingUp, AlertCircle, PlusCircle, 
  Video, Phone, PhoneOff, Mic, MicOff, VideoOff, Upload, FileText, 
  PenTool, CheckCircle, Clock, DollarSign, Wallet, CreditCard, 
  Send, Download, History, ChevronDown, ChevronUp, X, Eye
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { CollaborationRequestCard } from '../../components/collaboration/CollaborationRequestCard';
import { InvestorCard } from '../../components/investor/InvestorCard';
import { useAuth } from '../../context/AuthContext';
import { CollaborationRequest } from '../../types';
import { getRequestsForEntrepreneur } from '../../data/collaborationRequests';
import { investors } from '../../data/users';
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

export const EntrepreneurDashboard: React.FC = () => {
  const { user } = useAuth();
  const [collaborationRequests, setCollaborationRequests] = useState<CollaborationRequest[]>([]);
  const [recommendedInvestors, setRecommendedInvestors] = useState(investors.slice(0, 3));
  
  // Calendar & Meeting States
  const [showCalendar, setShowCalendar] = useState(false);
  const [availabilitySlots, setAvailabilitySlots] = useState<AvailabilitySlot[]>([]);
  const [meetingRequests, setMeetingRequests] = useState<MeetingRequest[]>([
    {
      id: '1',
      from: 'inv1',
      fromName: 'Sarah Johnson (Angel Investor)',
      to: user?.id || '',
      start: new Date(Date.now() + 86400000 * 2),
      end: new Date(Date.now() + 86400000 * 2 + 3600000),
      status: 'pending'
    },
    {
      id: '2',
      from: 'inv2',
      fromName: 'Michael Chen (VC Partner)',
      to: user?.id || '',
      start: new Date(Date.now() + 86400000 * 5),
      end: new Date(Date.now() + 86400000 * 5 + 3600000),
      status: 'accepted',
      meetingLink: 'https://meet.example.com/abc123'
    }
  ]);
  const [selectedSlot, setSelectedSlot] = useState<{ start: Date; end: Date } | null>(null);
  const [newSlotStart, setNewSlotStart] = useState('');
  const [newSlotEnd, setNewSlotEnd] = useState('');
  
  // Video Call States
  const [isInCall, setIsInCall] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const [activeMeeting, setActiveMeeting] = useState<MeetingRequest | null>(null);
  
  // Document Chamber States
  const [documents, setDocuments] = useState<Document[]>([
    {
      id: '1',
      name: 'Investment_Term_Sheet.pdf',
      type: 'application/pdf',
      size: 2450000,
      uploadDate: new Date(Date.now() - 86400000 * 3),
      status: 'review',
      url: '#'
    },
    {
      id: '2',
      name: 'NDA_Agreement.pdf',
      type: 'application/pdf',
      size: 890000,
      uploadDate: new Date(Date.now() - 86400000 * 7),
      status: 'signed',
      url: '#'
    }
  ]);
  const [showSignaturePad, setShowSignaturePad] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  
  // Payment States
  const [wallet, setWallet] = useState<Wallet>({ balance: 12500, currency: 'USD' });
  const [transactions, setTransactions] = useState<Transaction[]>([
    {
      id: '1',
      amount: 10000,
      sender: 'Sarah Johnson',
      receiver: user?.name || 'Startup XYZ',
      status: 'completed',
      date: new Date(Date.now() - 86400000 * 2),
      type: 'funding'
    },
    {
      id: '2',
      amount: 2500,
      sender: user?.name || 'Startup XYZ',
      receiver: 'Legal Services',
      status: 'completed',
      date: new Date(Date.now() - 86400000 * 5),
      type: 'transfer'
    }
  ]);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentRecipient, setPaymentRecipient] = useState('');
  const [paymentType, setPaymentType] = useState<'deposit' | 'withdraw' | 'transfer'>('transfer');
  const [fundingAmount, setFundingAmount] = useState('');
  const [selectedInvestor, setSelectedInvestor] = useState('');
  
  useEffect(() => {
    if (user) {
      const requests = getRequestsForEntrepreneur(user.id);
      setCollaborationRequests(requests);
    }
  }, [user]);
  
  const handleRequestStatusUpdate = (requestId: string, status: 'accepted' | 'rejected') => {
    setCollaborationRequests(prevRequests => 
      prevRequests.map(req => 
        req.id === requestId ? { ...req, status } : req
      )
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
  
  const handleMeetingRequestResponse = (requestId: string, accept: boolean) => {
    setMeetingRequests(prev => prev.map(req => 
      req.id === requestId 
        ? { ...req, status: accept ? 'accepted' : 'declined', meetingLink: accept ? `https://meet.example.com/${Date.now()}` : undefined }
        : req
    ));
  };
  
  // Video Call Functions
  const startCall = (meeting: MeetingRequest) => {
    setActiveMeeting(meeting);
    setIsInCall(true);
    // Mock WebRTC - in real implementation, would initialize peer connection
    if (localVideoRef.current) {
      navigator.mediaDevices.getUserMedia({ video: true, audio: true })
        .then(stream => {
          if (localVideoRef.current) localVideoRef.current.srcObject = stream;
        })
        .catch(err => console.error('Error accessing media devices:', err));
    }
  };
  
  const endCall = () => {
    if (localVideoRef.current && localVideoRef.current.srcObject) {
      const tracks = (localVideoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
      localVideoRef.current.srcObject = null;
    }
    setIsInCall(false);
    setActiveMeeting(null);
    setIsMuted(false);
    setIsVideoOff(false);
  };
  
  const toggleMute = () => {
    if (localVideoRef.current && localVideoRef.current.srcObject) {
      const audioTracks = (localVideoRef.current.srcObject as MediaStream).getAudioTracks();
      audioTracks.forEach(track => track.enabled = isMuted);
      setIsMuted(!isMuted);
    }
  };
  
  const toggleVideo = () => {
    if (localVideoRef.current && localVideoRef.current.srcObject) {
      const videoTracks = (localVideoRef.current.srcObject as MediaStream).getVideoTracks();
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
    }
  };
  
  const openSignaturePad = (doc: Document) => {
    setSelectedDocument(doc);
    setShowSignaturePad(true);
    setSignature(null);
    // Clear canvas
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
      }
    }
  };
  
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.beginPath();
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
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
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        ctx.lineTo(x, y);
        ctx.stroke();
      }
    }
  };
  
  const stopDrawing = () => {
    setIsDrawing(false);
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        ctx.beginPath();
      }
    }
  };
  
  const saveSignature = () => {
    if (canvasRef.current) {
      const signatureData = canvasRef.current.toDataURL();
      setSignature(signatureData);
      if (selectedDocument) {
        setDocuments(prev => prev.map(doc => 
          doc.id === selectedDocument.id 
            ? { ...doc, status: 'signed' }
            : doc
        ));
      }
      setShowSignaturePad(false);
    }
  };
  
  const updateDocumentStatus = (docId: string, status: 'draft' | 'review' | 'signed') => {
    setDocuments(prev => prev.map(doc => 
      doc.id === docId ? { ...doc, status } : doc
    ));
  };
  
  // Payment Functions
  const processPayment = () => {
    const amount = parseFloat(paymentAmount);
    if (isNaN(amount) || amount <= 0) return;
    
    let newBalance = wallet.balance;
    let newTransaction: Transaction | null = null;
    
    if (paymentType === 'deposit') {
      newBalance += amount;
      newTransaction = {
        id: Date.now().toString(),
        amount,
        sender: 'Bank Account',
        receiver: user?.name || 'Startup XYZ',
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
        sender: user?.name || 'Startup XYZ',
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
        sender: user?.name || 'Startup XYZ',
        receiver: paymentRecipient,
        status: 'completed',
        date: new Date(),
        type: 'transfer'
      };
    }
    
    if (newTransaction) {
      setWallet({ ...wallet, balance: newBalance });
      setTransactions([newTransaction, ...transactions]);
    }
    
    setShowPaymentModal(false);
    setPaymentAmount('');
    setPaymentRecipient('');
  };
  
  const requestFunding = () => {
    const amount = parseFloat(fundingAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Please enter a valid amount');
      return;
    }
    if (!selectedInvestor) {
      alert('Please select an investor');
      return;
    }
    
    // Mock funding request
    const newTransaction: Transaction = {
      id: Date.now().toString(),
      amount,
      sender: selectedInvestor,
      receiver: user?.name || 'Startup XYZ',
      status: 'pending',
      date: new Date(),
      type: 'funding'
    };
    setTransactions([newTransaction, ...transactions]);
    alert(`Funding request of $${amount} sent to ${selectedInvestor}`);
    setFundingAmount('');
    setSelectedInvestor('');
  };
  
  if (!user) return null;
  
  const pendingRequests = collaborationRequests.filter(req => req.status === 'pending');
  const pendingMeetings = meetingRequests.filter(req => req.status === 'pending');
  const confirmedMeetings = meetingRequests.filter(req => req.status === 'accepted');
  
  return (
    <div className="space-y-8 animate-fade-in pb-8">
      {/* ===== SECTION 1: HEADER ===== */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Welcome, {user.name}</h1>
          <p className="text-gray-600">Here's what's happening with your startup today</p>
        </div>
        <Link to="/investors">
          <Button leftIcon={<PlusCircle size={18} />}>Find Investors</Button>
        </Link>
      </div>

      {/* ===== SECTION 2: SUMMARY CARDS ===== */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Dashboard Overview</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <Card className="bg-primary-50 border border-primary-100">
            <CardBody>
              <div className="flex items-center">
                <div className="p-3 bg-primary-100 rounded-full mr-4">
                  <Bell size={20} className="text-primary-700" />
                </div>
                <div>
                  <p className="text-sm font-medium text-primary-700">Pending Requests</p>
                  <h3 className="text-xl font-semibold text-primary-900">{pendingRequests.length}</h3>
                </div>
              </div>
            </CardBody>
          </Card>

          <Card className="bg-secondary-50 border border-secondary-100">
            <CardBody>
              <div className="flex items-center">
                <div className="p-3 bg-secondary-100 rounded-full mr-4">
                  <Users size={20} className="text-secondary-700" />
                </div>
                <div>
                  <p className="text-sm font-medium text-secondary-700">Connections</p>
                  <h3 className="text-xl font-semibold text-secondary-900">
                    {collaborationRequests.filter(req => req.status === 'accepted').length}
                  </h3>
                </div>
              </div>
            </CardBody>
          </Card>

          <Card className="bg-accent-50 border border-accent-100">
            <CardBody>
              <div className="flex items-center">
                <div className="p-3 bg-accent-100 rounded-full mr-4">
                  <CalendarIcon size={20} className="text-accent-700" />
                </div>
                <div>
                  <p className="text-sm font-medium text-accent-700">Meetings</p>
                  <h3 className="text-xl font-semibold text-accent-900">{confirmedMeetings.length}</h3>
                </div>
              </div>
            </CardBody>
          </Card>

          <Card className="bg-success-50 border border-success-100">
            <CardBody>
              <div className="flex items-center">
                <div className="p-3 bg-green-100 rounded-full mr-4">
                  <TrendingUp size={20} className="text-success-700" />
                </div>
                <div>
                  <p className="text-sm font-medium text-success-700">Profile Views</p>
                  <h3 className="text-xl font-semibold text-success-900">24</h3>
                </div>
              </div>
            </CardBody>
          </Card>

          <Card className="bg-gradient-to-r from-yellow-50 to-amber-50 border border-yellow-200">
            <CardBody>
              <div className="flex items-center">
                <div className="p-3 bg-yellow-100 rounded-full mr-4">
                  <Wallet size={20} className="text-yellow-700" />
                </div>
                <div>
                  <p className="text-sm font-medium text-yellow-700">Wallet Balance</p>
                  <h3 className="text-xl font-semibold text-yellow-900">
                    {wallet.currency} {wallet.balance.toLocaleString()}
                  </h3>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>

      {/* ===== SECTION 3: COLLABORATION REQUESTS ===== */}
      <Card>
        <CardHeader className="flex justify-between items-center">
          <h2 className="text-lg font-medium text-gray-900">Collaboration Requests</h2>
          <Badge variant="primary">{pendingRequests.length} pending</Badge>
        </CardHeader>
        <CardBody>
          {collaborationRequests.length > 0 ? (
            <div className="space-y-4">
              {collaborationRequests.map(request => (
                <CollaborationRequestCard
                  key={request.id}
                  request={request}
                  onStatusUpdate={handleRequestStatusUpdate}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
                <AlertCircle size={24} className="text-gray-500" />
              </div>
              <p className="text-gray-600">No collaboration requests yet</p>
            </div>
          )}
        </CardBody>
      </Card>

      {/* ===== SECTION 4: RECOMMENDED INVESTORS ===== */}
      <Card>
        <CardHeader className="flex justify-between items-center">
          <h2 className="text-lg font-medium text-gray-900">Recommended Investors</h2>
          <Link to="/investors" className="text-sm font-medium text-primary-600">View all</Link>
        </CardHeader>
        <CardBody className="space-y-4">
          {recommendedInvestors.map(investor => (
            <InvestorCard key={investor.id} investor={investor} showActions={false} />
          ))}
        </CardBody>
      </Card>

      {/* ===== SECTION 5: CALENDAR & SCHEDULING ===== */}
      <Card>
        <CardHeader className="flex justify-between items-center">
          <h2 className="text-lg font-medium text-gray-900">Schedule & Availability</h2>
          <Button variant="ghost" size="sm" onClick={() => setShowCalendar(!showCalendar)}>
            <CalendarIcon size={16} className="mr-2" />
            {showCalendar ? 'Hide Calendar' : 'Show Calendar'}
          </Button>
        </CardHeader>
        <CardBody>
          {showCalendar && (
            <div className="space-y-6">
              <div>
                <Calendar
                  onChange={(value) => console.log(value)}
                  value={new Date()}
                  tileClassName={({ date }) => {
                    const hasSlot = availabilitySlots.some(slot =>
                      slot.start.toDateString() === date.toDateString()
                    );
                    return hasSlot ? 'bg-primary-100 rounded-full' : '';
                  }}
                />
              </div>

              <div className="border-t pt-6">
                <h3 className="text-base font-semibold mb-4">Add Availability Slot</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
                    <input
                      type="datetime-local"
                      value={newSlotStart}
                      onChange={(e) => setNewSlotStart(e.target.value)}
                      className="w-full px-3 py-2 border rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
                    <input
                      type="datetime-local"
                      value={newSlotEnd}
                      onChange={(e) => setNewSlotEnd(e.target.value)}
                      className="w-full px-3 py-2 border rounded-md"
                    />
                  </div>
                </div>
                <Button onClick={addAvailabilitySlot}>Add Slot</Button>

                {availabilitySlots.length > 0 && (
                  <div className="mt-4 pt-4 border-t">
                    <h4 className="text-sm font-semibold text-gray-900 mb-3">Your Availability</h4>
                    <div className="space-y-2 bg-blue-50 rounded-lg p-4">
                      {availabilitySlots.map(slot => (
                        <div key={slot.id} className="text-sm text-gray-700 p-2 bg-white rounded border border-blue-200">
                          <div className="font-medium">{slot.start.toLocaleDateString()}</div>
                          <div className="text-xs text-gray-600">{slot.start.toLocaleTimeString()} - {slot.end.toLocaleTimeString()}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      {/* ===== SECTION 6: MEETING REQUESTS ===== */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <h2 className="text-lg font-medium text-gray-900">Pending Meeting Requests</h2>
          </CardHeader>
          <CardBody>
            {pendingMeetings.length > 0 ? (
              <div className="space-y-3">
                {pendingMeetings.map(meeting => (
                  <div key={meeting.id} className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                    <p className="text-sm font-semibold text-gray-900">{meeting.fromName}</p>
                    <p className="text-xs text-gray-600 mt-1">
                      📅 {meeting.start.toLocaleDateString()} • {meeting.start.toLocaleTimeString()} - {meeting.end.toLocaleTimeString()}
                    </p>
                    <div className="flex gap-2 mt-3">
                      <Button size="sm" onClick={() => handleMeetingRequestResponse(meeting.id, true)}>
                        <CheckCircle size={14} className="mr-1" /> Accept
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleMeetingRequestResponse(meeting.id, false)}>
                        Decline
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-gray-500 py-8">No pending meeting requests</p>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-medium text-gray-900">Confirmed Meetings</h2>
          </CardHeader>
          <CardBody>
            {confirmedMeetings.length > 0 ? (
              <div className="space-y-3">
                {confirmedMeetings.map(meeting => (
                  <div key={meeting.id} className="bg-green-50 p-4 rounded-lg border border-green-200">
                    <p className="text-sm font-semibold text-gray-900">{meeting.fromName}</p>
                    <p className="text-xs text-gray-600 mt-1">
                      📅 {meeting.start.toLocaleDateString()} • {meeting.start.toLocaleTimeString()} - {meeting.end.toLocaleTimeString()}
                    </p>
                    <Button size="sm" className="mt-3 w-full" onClick={() => startCall(meeting)}>
                      <Video size={14} className="mr-1" /> Join Call
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-gray-500 py-8">No confirmed meetings yet</p>
            )}
          </CardBody>
        </Card>
      </div>

      {/* ===== SECTION 7: VIDEO CALL ===== */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-medium text-gray-900">Video Call Interface</h2>
        </CardHeader>
        <CardBody>
          {isInCall ? (
            <div className="space-y-4">
              <div className="relative bg-gray-900 rounded-lg overflow-hidden aspect-video">
                <video ref={remoteVideoRef} className="w-full h-full object-cover" autoPlay playsInline />
                <video ref={localVideoRef} className="absolute bottom-2 right-2 w-24 h-18 rounded border-2 border-white object-cover" autoPlay playsInline muted />
              </div>
              <div className="flex justify-center gap-3 bg-gray-50 p-4 rounded-lg">
                <Button variant={isMuted ? "secondary" : "primary"} onClick={toggleMute}>
                  {isMuted ? <MicOff size={18} /> : <Mic size={18} />}
                  <span className="ml-2">{isMuted ? 'Muted' : 'Unmuted'}</span>
                </Button>
                <Button variant={isVideoOff ? "secondary" : "primary"} onClick={toggleVideo}>
                  {isVideoOff ? <VideoOff size={18} /> : <Video size={18} />}
                  <span className="ml-2">{isVideoOff ? 'Video Off' : 'Video On'}</span>
                </Button>
                <Button variant="danger" onClick={endCall}>
                  <PhoneOff size={18} className="mr-2" /> End Call
                </Button>
              </div>
              <div className="text-center bg-blue-50 p-3 rounded-lg">
                <p className="text-sm font-medium text-gray-900">In call with {activeMeeting?.fromName}</p>
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary-100 mb-4">
                <Video size={32} className="text-primary-600" />
              </div>
              <p className="text-gray-600">No active call. Join a meeting from your confirmed meetings above.</p>
            </div>
          )}
        </CardBody>
      </Card>

      {/* ===== SECTION 8: DOCUMENT CHAMBER ===== */}
      <Card>
        <CardHeader className="flex justify-between items-center">
          <h2 className="text-lg font-medium text-gray-900">Document Chamber</h2>
          <label className="cursor-pointer">
            <Button variant="outline" size="sm" as="span">
              <Upload size={14} className="mr-1" /> Upload Document
            </Button>
            <input type="file" className="hidden" onChange={handleFileUpload} accept=".pdf,.doc,.docx" />
          </label>
        </CardHeader>
        <CardBody>
          {documents.length > 0 ? (
            <div className="space-y-3">
              {documents.map(doc => (
                <div key={doc.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition">
                  <div className="flex items-center gap-3 flex-1">
                    <FileText size={24} className="text-primary-600 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-gray-900 truncate">{doc.name}</p>
                      <p className="text-xs text-gray-500">
                        {(doc.size / 1024 / 1024).toFixed(2)} MB • {doc.uploadDate.toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <Badge variant={
                      doc.status === 'signed' ? 'success' :
                      doc.status === 'review' ? 'warning' : 'secondary'
                    }>
                      {doc.status === 'signed' ? <CheckCircle size={12} className="mr-1" /> :
                       doc.status === 'review' ? <Clock size={12} className="mr-1" /> : null}
                      {doc.status.charAt(0).toUpperCase() + doc.status.slice(1)}
                    </Badge>
                    <Button size="sm" variant="ghost" onClick={() => window.open(doc.url, '_blank')}>
                      <Eye size={16} />
                    </Button>
                    {doc.status !== 'signed' && (
                      <Button size="sm" variant="ghost" onClick={() => openSignaturePad(doc)}>
                        <PenTool size={16} />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <FileText size={32} className="text-gray-400 mx-auto mb-2" />
              <p className="text-gray-500">No documents uploaded yet</p>
            </div>
          )}
        </CardBody>
      </Card>

      {/* ===== SECTION 9: PAYMENTS & WALLET MANAGEMENT ===== */}
      <Card>
        <CardHeader className="flex justify-between items-center">
          <h2 className="text-lg font-medium text-gray-900">Payments & Funding</h2>
          <Button size="sm" variant="outline" onClick={() => setShowPaymentModal(true)}>
            <CreditCard size={14} className="mr-1" /> New Transaction
          </Button>
        </CardHeader>
        <CardBody>
          {/* Quick Actions */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200 cursor-pointer hover:bg-blue-100 transition" onClick={() => {
              setPaymentType('deposit');
              setShowPaymentModal(true);
            }}>
              <div className="flex items-center text-blue-700">
                <DollarSign size={18} className="mr-2" />
                <span className="font-medium text-sm">Deposit</span>
              </div>
            </div>

            <div className="p-4 bg-purple-50 rounded-lg border border-purple-200 cursor-pointer hover:bg-purple-100 transition" onClick={() => {
              setPaymentType('withdraw');
              setShowPaymentModal(true);
            }}>
              <div className="flex items-center text-purple-700">
                <Send size={18} className="mr-2" />
                <span className="font-medium text-sm">Withdraw</span>
              </div>
            </div>

            <div className="p-4 bg-orange-50 rounded-lg border border-orange-200 cursor-pointer hover:bg-orange-100 transition" onClick={() => {
              setPaymentType('transfer');
              setShowPaymentModal(true);
            }}>
              <div className="flex items-center text-orange-700">
                <Send size={18} className="mr-2" />
                <span className="font-medium text-sm">Transfer</span>
              </div>
            </div>
          </div>

          {/* Funding Request Section */}
          <div className="bg-green-50 p-4 rounded-lg border border-green-200 mb-6">
            <h3 className="text-base font-semibold text-gray-900 mb-3">Request Funding From Investor</h3>
            <div className="space-y-3">
              <select
                className="w-full px-3 py-2 text-sm border rounded-md bg-white"
                value={selectedInvestor}
                onChange={(e) => setSelectedInvestor(e.target.value)}
              >
                <option value="">Select an Investor</option>
                {investors.slice(0, 5).map(inv => (
                  <option key={inv.id} value={inv.name}>{inv.name}</option>
                ))}
              </select>
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="Enter amount"
                  className="flex-1 px-3 py-2 text-sm border rounded-md"
                  value={fundingAmount}
                  onChange={(e) => setFundingAmount(e.target.value)}
                />
                <Button onClick={requestFunding} className="whitespace-nowrap">
                  <Send size={16} className="mr-2" /> Send Request
                </Button>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* ===== SECTION 10: TRANSACTION HISTORY ===== */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-medium text-gray-900">Transaction History</h2>
        </CardHeader>
        <CardBody>
          {transactions.length > 0 ? (
            <div className="space-y-2">
              {transactions.slice(0, 10).map(tx => (
                <div key={tx.id} className="flex justify-between items-center p-4 border rounded-lg hover:bg-gray-50 transition">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                      {tx.type === 'funding' ? <DollarSign size={18} className="text-green-600" /> :
                       tx.type === 'deposit' ? <Download size={18} className="text-blue-600" /> :
                       <Send size={18} className="text-orange-600" />}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">
                        {tx.type === 'funding' ? '💰 Funding Received' :
                         tx.type === 'deposit' ? '📥 Deposit' :
                         '📤 Transfer'}
                      </p>
                      <p className="text-sm text-gray-600">{tx.sender} → {tx.receiver}</p>
                      <p className="text-xs text-gray-500">{tx.date.toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`text-lg font-semibold ${tx.sender === user.name ? 'text-red-600' : 'text-green-600'}`}>
                      {tx.sender === user.name ? '-' : '+'}${tx.amount.toLocaleString()}
                    </p>
                    <Badge variant={tx.status === 'completed' ? 'success' : 'warning'}>
                      {tx.status.charAt(0).toUpperCase() + tx.status.slice(1)}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <History size={32} className="text-gray-400 mx-auto mb-2" />
              <p className="text-gray-500">No transactions yet</p>
            </div>
          )}
        </CardBody>
      </Card>
      
      {/* Signature Pad Modal */}
      {showSignaturePad && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96">
            <h3 className="text-lg font-medium mb-3">Sign Document</h3>
            <canvas 
              ref={canvasRef}
              width={400}
              height={200}
              className="border rounded-md w-full bg-white cursor-crosshair"
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
            />
            <div className="flex justify-end gap-2 mt-4">
              <Button variant="outline" onClick={() => setShowSignaturePad(false)}>Cancel</Button>
              <Button onClick={saveSignature}>Sign</Button>
            </div>
          </div>
        </div>
      )}
      
      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96">
            <h3 className="text-lg font-medium mb-3">
              {paymentType === 'deposit' ? 'Deposit Funds' : 
               paymentType === 'withdraw' ? 'Withdraw Funds' : 'Send Money'}
            </h3>
            <div className="space-y-3">
              {paymentType === 'transfer' && (
                <input
                  type="text"
                  placeholder="Recipient Name"
                  className="w-full px-3 py-2 border rounded-md"
                  value={paymentRecipient}
                  onChange={(e) => setPaymentRecipient(e.target.value)}
                />
              )}
              <input
                type="number"
                placeholder="Amount"
                className="w-full px-3 py-2 border rounded-md"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
              />
              <div className="flex justify-end gap-2 mt-4">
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
    </div>
  );
};