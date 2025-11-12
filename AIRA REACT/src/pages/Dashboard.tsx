  const getMapTileUrl = (lat: number, lng: number, zoom: number = 14): string => {
    const x = Math.floor(((lng + 180) / 360) * Math.pow(2, zoom));
    const y = Math.floor(
      ((1 - Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) / 2) *
        Math.pow(2, zoom)
    );
    return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${zoom}/${y}/${x}`;
  };

  const generateCustomMapSvg = (lat: number, lng: number): string => {
    const svgContent = `
      <svg width="400" height="300" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="dots" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="10" cy="10" r="1" fill="#e5e7eb"/>
          </pattern>
        </defs>
        <rect width="400" height="300" fill="#f3f4f6"/>
        <rect width="400" height="300" fill="url(#dots)"/>
        <g transform="translate(200, 150)">
          <circle cx="0" cy="0" r="12" fill="#ef4444" opacity="0.1"/>
          <circle cx="0" cy="0" r="8" fill="#dc2626" opacity="0.2"/>
          <circle cx="0" cy="0" r="4" fill="#dc2626"/>
          <polygon points="0,-6 2,2 -2,2" fill="#dc2626"/>
        </g>
        <text x="10" y="25" font-size="12" fill="#6b7280">📍 ${lat.toFixed(4)}, ${lng.toFixed(4)}</text>
      </svg>
    `;
    return 'data:image/svg+xml;base64,' + btoa(svgContent);
  };  const generateMapPreview = (lat: number, lng: number): string => {
    return `https://tile.openstreetmap.org/15/${Math.floor((lng + 180) / 360 * Math.pow(2, 15))}/${Math.floor((1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * Math.pow(2, 15))}.png`;
  };
import { Navbar } from '@/components/Navbar';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, Clock, Eye, Zap, Camera, TrendingUp, ArrowUpRight, MapPin } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { collection, query, orderBy, limit, onSnapshot, where, Timestamp } from 'firebase/firestore';
import { db } from '@/firebase';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const Dashboard = () => {
  const { user } = useAuth();
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState({
    detections: 0,
    interactions: 0,
  });
  const [latestFrame, setLatestFrame] = useState<string | null>(null);
  const [weeklyData, setWeeklyData] = useState<any[]>([]);
  const [featureStats, setFeatureStats] = useState<any[]>([]);
  const [sessionStart] = useState(Date.now());
  const [sessionTime, setSessionTime] = useState(0);
  const [todayCount, setTodayCount] = useState(0);
  const [locations, setLocations] = useState<any[]>([]);
  const [latestLocation, setLatestLocation] = useState<any>(null);
  

  // Reverse geocoding function using Nominatim (free, no API key needed)
  const getPlaceName = async (lat: number, lng: number): Promise<string> => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
        { headers: { 'Accept-Language': 'en' } }
      );
      const data = await response.json();
      
      // Return the most specific address component
      if (data.address) {
        return (
          data.address.amenity ||
          data.address.building ||
          data.address.road ||
          data.address.village ||
          data.address.city ||
          data.address.county ||
          data.address.state ||
          `${lat.toFixed(4)}, ${lng.toFixed(4)}`
        );
      }
      return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    } catch (error) {
      console.error('Geocoding error:', error);
      return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    }
  };
  

  // Face emoji for different features
  const featureEmojis: { [key: string]: string } = {
    face_detection: '😊',
    object_detection: '🎯',
    scene_analysis: '🏢',
    text_recognition: '📄',
    person_detection: '👤',
    emotion_detection: '😌',
    smile_detection: '😁',
    age_estimation: '👶',
    gender_detection: '👨',
    interaction: '🤝',
    processing: '⚙️',
    completed: '✨',
    analyzing: '🔍',
    unknown: '🤖'
  };

  const getEmoji = (feature: string): string => {
    const normalized = feature?.toLowerCase().replace(/\s+/g, '_') || 'unknown';
    return featureEmojis[normalized] || featureEmojis['unknown'];
  };

  const formatTimestamp = (timestamp: any): string => {
    if (!timestamp) return '--';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp.seconds * 1000);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setSessionTime(Math.floor((Date.now() - sessionStart) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [sessionStart]);

  const formatSessionTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  useEffect(() => {
    if (!user?.uid) return;

    const interactionsRef = collection(db, 'users', user.uid, 'interactions');
    
    // Today's data
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayQuery = query(
      interactionsRef,
      where('timestamp', '>=', Timestamp.fromDate(today)),
      orderBy('timestamp', 'desc')
    );

    const unsubscribeToday = onSnapshot(todayQuery, (snapshot) => {
      setTodayCount(snapshot.size);
    });

    // Recent interactions
    const interactionsQuery = query(interactionsRef, orderBy('timestamp', 'desc'), limit(10));

    const unsubscribeInteractions = onSnapshot(interactionsQuery, (snapshot) => {
      const activities: any[] = [];
      const featureMap: { [key: string]: number } = {};
      
      snapshot.forEach((doc) => {
        const data = doc.data();
        activities.push({ ...data, id: doc.id });
        
        const feature = data.feature || 'Unknown';
        featureMap[feature] = (featureMap[feature] || 0) + 1;
      });
      
      setRecentActivity(activities);
      setAnalytics({
        detections: activities.filter(a => a.feature?.toLowerCase().includes('detect')).length,
        interactions: activities.length,
      });

      // Feature distribution
      const features = Object.entries(featureMap)
        .map(([name, value]) => ({
          name: name.replace(/_/g, ' ').substring(0, 15),
          value,
        }))
        .slice(0, 4);
      setFeatureStats(features);

      // Weekly chart
      const dayMap: { [key: string]: number } = {};
      const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
      
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dayName = days[date.getDay()];
        if (!dayMap[dayName]) dayMap[dayName] = 0;
      }

      activities.forEach((activity) => {
        if (activity.timestamp) {
          const date = activity.timestamp.toDate();
          const dayName = days[date.getDay()];
          if (dayMap[dayName] !== undefined) {
            dayMap[dayName]++;
          }
        }
      });

      const chartData = Object.entries(dayMap).map(([day, count]) => ({
        day,
        count,
      }));
      setWeeklyData(chartData);
    });

    // Latest frame
    const framesRef = collection(db, 'users', user.uid, 'frames');
    const framesQuery = query(framesRef, orderBy('timestamp', 'desc'), limit(10));

    const unsubscribeFrames = onSnapshot(framesQuery, (snapshot) => {
      if (!snapshot.empty) {
        const frames: any[] = [];
        snapshot.forEach((doc) => {
          frames.push({ image: doc.data().image, id: doc.id, timestamp: doc.data().timestamp });
        });
        const latestDoc = snapshot.docs[0];
        setLatestFrame(latestDoc.data().image);
        sessionStorage.setItem('frames', JSON.stringify(frames));
      }
    });

    // Locations - 5 latest
    const locationsRef = collection(db, 'users', user.uid, 'locations');
    const locationsQuery = query(locationsRef, orderBy('timestamp', 'desc'), limit(5));

    const unsubscribeLocations = onSnapshot(locationsQuery, async (snapshot) => {
      const locationsList: any[] = [];
      
      for (const doc of snapshot.docs) {
        const data = doc.data();
        
        // Fetch place name if address is not available
        const address = data.address || await getPlaceName(data.latitude, data.longitude);
        
        locationsList.push({ 
          ...data, 
          id: doc.id,
          address: address 
        });
      }
      
      setLocations(locationsList);
      
      // Set latest location
      if (locationsList.length > 0) {
        setLatestLocation(locationsList[0]);
      }
    });

    return () => {
      unsubscribeToday();
      unsubscribeInteractions();
      unsubscribeFrames();
      unsubscribeLocations();
    };
  }, [user?.uid]);

  const COLORS = ['#6366F1', '#818CF8', '#A5B4FC', '#60A5FA'];

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="pt-24 pb-6 container mx-auto px-6 max-w-[1400px]">

        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-1">
                Welcome back, <span className="text-[#6366F1] font-bold">{user?.name}</span> 👋
              </h1>
              <p className="text-gray-600 font-medium">
                Monitor and analyze your AI vision activities
              </p>
            </div>
            <div className="flex items-center gap-4">
              <button className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
                Vision Engine
              </button>
              <button className="px-4 py-2 bg-[#6366F1] text-white rounded-lg text-sm font-medium hover:bg-[#4F46E5] flex items-center gap-2">
                <Camera className="w-4 h-4" />
                Live Cam
              </button>
            </div>
          </div>
        </div>

        {/* Stats Cards Row */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <Card className="bg-gradient-to-br from-[#6366F1] to-[#818CF8] text-white p-5 border-0 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold">Total Interactions</span>
              <span className="text-2xl">🎯</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold">{analytics.interactions}</span>
            </div>
            <div className="flex items-center gap-1 mt-2">
              <TrendingUp className="w-3 h-3" />
              <span className="text-xs font-medium">Increased from last session</span>
            </div>
          </Card>

          <Card className="bg-white border border-gray-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-gray-900">Ended Today</span>
              <span className="text-2xl">✅</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold text-gray-900">{todayCount}</span>
            </div>
            <div className="flex items-center gap-1 mt-2">
              <TrendingUp className="w-3 h-3 text-[#6366F1]" />
              <span className="text-xs font-medium text-gray-700">Increased from yesterday</span>
            </div>
          </Card>

          <Card className="bg-white border border-gray-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-gray-900">Running Detections</span>
              <span className="text-2xl">🤖</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold text-gray-900">{analytics.detections}</span>
            </div>
            <div className="flex items-center gap-1 mt-2">
              <Activity className="w-3 h-3 text-[#6366F1]" />
              <span className="text-xs font-medium text-gray-700">Active processing</span>
            </div>
          </Card>

          <Card className="bg-white border border-gray-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-gray-900">Session Time</span>
              <Clock className="w-4 h-4 text-gray-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-gray-900">{formatSessionTime(sessionTime)}</span>
            </div>
            <div className="mt-2">
              <span className="text-xs font-medium text-gray-700">Current session</span>
            </div>
          </Card>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-3 gap-6 mb-6">
          
          {/* Latest Frame - Left */}
          <Card className="bg-white border border-gray-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-gray-900">Latest Vision Frame</h2>
              <ArrowUpRight className="w-4 h-4 text-gray-400" />
            </div>
            <p className="text-xs font-medium text-gray-600 mb-3">
              Real-time capture from AI assistant
            </p>
            
            <div className="relative rounded-lg overflow-hidden bg-gray-100 aspect-video mb-3">
              {latestFrame ? (
                <>
                  <img
                    src={`data:image/jpeg;base64,${latestFrame}`}
                    alt="Latest Frame"
                    className="w-full h-full object-cover animate-pulse"
                  />
                </>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <Camera className="w-10 h-10 text-gray-300 mx-auto mb-2 animate-pulse" />
                    <p className="text-xs text-gray-500">No frame yet</p>
                  </div>
                </div>
              )}
            </div>

            <div className="text-xs font-medium text-gray-700">
              {latestFrame ? 'Processing time: ~150ms' : 'Waiting for capture...'}
            </div>
          </Card>

          {/* Live Map Location - Middle */}
          <Card className="bg-white border border-gray-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-gray-900">🗺️ Live Location</h2>
              {latestLocation && <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>}
            </div>

            <div className="rounded-lg overflow-hidden border border-gray-200 relative h-[200px] bg-cover bg-center" style={{ backgroundImage: `url(${latestLocation ? "https://img.freepik.com/free-vector/cartoon-people-hiking-together_23-2149012383.jpg" : "https://img.freepik.com/free-vector/cartoon-people-hiking-together_23-2149012383.jpg"})`, backgroundSize: 'cover', backgroundPosition: 'top' }}>
            </div>

            {latestLocation ? (
              <div className="mt-3 p-3 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border border-green-200">
                <div className="flex items-start gap-3">
                  <span className="text-3xl flex-shrink-0">📍</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Current Location</p>
                    <p className="text-sm font-bold text-gray-900 mt-1">
                      {latestLocation.address || 'Location Pinned'}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-3 text-center">
                <p className="text-xs font-medium text-gray-500">🌍 Waiting for location data...</p>
              </div>
            )}
          </Card>

          {/* Feature Distribution */}
          <Card className="bg-white border border-gray-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-gray-900">🎨 Feature Usage</h2>
              <ArrowUpRight className="w-4 h-4 text-gray-400" />
            </div>

            {featureStats.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie
                      data={featureStats}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={70}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {featureStats.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 mt-3">
                  {featureStats.map((item, index) => (
                    <div key={index} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-2 h-2 rounded-full" 
                          style={{ backgroundColor: COLORS[index % COLORS.length] }}
                        />
                        <span className="font-medium text-gray-700 capitalize">{getEmoji(item.name)} {item.name}</span>
                      </div>
                      <span className="font-bold text-gray-900">{item.value}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-[120px]">
                <p className="text-sm text-gray-400">No features used yet</p>
              </div>
            )}
          </Card>
        </div>

        {/* Bottom Section */}
        <div className="grid grid-cols-3 gap-6">
          
          {/* Recent Activity */}
          <Card className="col-span-2 bg-white border border-gray-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#6366F1]" />
                Recent Activity
              </h2>
              <button className="text-xs font-medium text-gray-700 hover:text-gray-900">View all</button>
            </div>

            <div className="space-y-2 max-h-[200px] overflow-y-auto">
              {recentActivity.length > 0 ? (
                recentActivity.slice(0, 10).map((activity, index) => (
                  <div
                    key={activity.id}
                    className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center flex-shrink-0 text-lg">
                      {getEmoji(activity.feature)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-gray-900 capitalize">
                        {activity.feature?.replace(/_/g, ' ') || 'Processing'}
                      </p>
                      <p className="text-xs font-medium text-gray-600 truncate">
                        {activity.output || 'Analyzing...'}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs font-medium text-gray-600">
                        {activity.timestamp?.seconds 
                          ? new Date(activity.timestamp.seconds * 1000).toLocaleTimeString('en-US', { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })
                          : '--'}
                      </p>
                      {activity.input && (
                        <Badge className="mt-1 bg-gray-100 text-gray-800 text-[10px] font-medium border-0 px-2 py-0">
                          {activity.input.substring(0, 8)}
                        </Badge>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <Activity className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">No activity yet</p>
                </div>
              )}
            </div>
          </Card>

          {/* Previous 5 Locations */}
          <Card className="bg-white border border-gray-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-gray-900">📍 Recent Locations</h2>
              <span className="text-xs font-medium text-gray-500">Latest 5</span>
            </div>

            {locations.length > 0 ? (
              <div className="space-y-2 max-h-[200px] overflow-y-auto">
                {locations.map((location) => (
                  <div
                    key={location.id}
                    className="flex items-start gap-2 p-2.5 rounded-lg hover:bg-gray-50 transition-colors border border-gray-100"
                  >
                    <div className="flex-shrink-0 w-12 h-12 rounded-md overflow-hidden border border-gray-200" style={{ backgroundImage: `url(${"https://img.freepik.com/free-vector/cartoon-people-hiking-together_23-2149012383.jpg"})`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-sm">📌</span>
                        <p className="text-xs font-bold text-gray-900 truncate">
                          {location.address || `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`}
                        </p>
                      </div>
                      <p className="text-xs font-medium text-gray-600 mt-1">
                        {formatTimestamp(location.timestamp)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-[150px]">
                <div className="text-center">
                  <MapPin className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-gray-400">No locations yet</p>
                </div>
              </div>
            )}
          </Card>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;