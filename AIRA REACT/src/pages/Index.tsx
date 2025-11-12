import { Link } from 'react-router-dom'; 
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Navbar } from '@/components/Navbar';
import { 
  Eye, 
  Camera, 
  FileText, 
  Shield, 
  ArrowRight, 
  Mail,
  MapPin,
  Phone,
  Github,
  Twitter,
  Linkedin
} from 'lucide-react';
import heroImage from '@/assets/MojoVision’s-Contact-Lenses.jpeg';

const Index = () => {
  const features = [
    { icon: Camera, title: 'Computer Vision', description: 'Advanced AI-powered real-time object detection and scene analysis.' },
    { icon: Eye, title: 'Object Recognition', description: 'Identify and describe objects, people, and obstacles accurately.' },
    { icon: FileText, title: 'Text Reading (OCR)', description: 'Read text from signs, documents, labels, and screens.' },
    { icon: Shield, title: 'Safety Alerts', description: 'Receive real-time warnings about potential hazards and obstacles.' }
  ];

  const stats = [
    { value: "99.8%", label: "Accuracy Rate", icon: Eye },
    { value: "<0.5s", label: "Response Time", icon: Camera },
    { value: "50+", label: "Languages", icon: FileText },
    { value: "24/7", label: "Availability", icon: Shield }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* Hero Section (slightly increased top padding) */}
      <section className="pt-36 pb-16 px-4 relative overflow-hidden bg-gradient-to-b from-blue-50 to-gray-50">
        <div className="absolute top-0 left-0 w-72 h-72 bg-blue-200 rounded-full opacity-20 animate-pulse-slow"></div>
        <div className="absolute bottom-0 right-0 w-64 h-64 bg-pink-200 rounded-full opacity-20 animate-pulse-slow"></div>
        
        <div className="container mx-auto relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="animate-fade-up">
              <div className="mb-6">
                <div className="inline-flex items-center px-4 py-2 bg-white/50 backdrop-blur-md rounded-full text-sm font-medium text-gray-700 mb-6 shadow-md animate-bounce-slow">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mr-2 animate-pulse" />
                  Powered by Advanced AI
                </div>
              </div>

              <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
                AI Becomes<br />
                <span className="text-gray-900">Your Eyes</span>
              </h1>

              <p className="text-xl text-gray-700 mb-8 leading-relaxed animate-fade-up">
                Experience the world through advanced AI vision technology. AIRA empowers 
                visually impaired individuals with real-time object recognition, text reading, 
                and intelligent navigation assistance.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 mb-8">
                <a href="#features">
                  <Button size="lg" className="bg-blue-600 text-white hover:bg-blue-700 transition-transform duration-300 hover:scale-105 shadow-lg">
                    Learn More
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </a>
                <Link to="/login">
                  <Button size="lg" className="bg-white border border-gray-300 text-gray-900 hover:bg-gray-100 transition-transform duration-300 hover:scale-105 shadow-md">
                    Explore AIRA
                  </Button>
                </Link>
              </div>

              <div className="flex items-center flex-wrap gap-4 text-sm">
                <div className="flex items-center space-x-3 px-4 py-3 bg-white/40 backdrop-blur-md rounded-lg shadow-sm">
                  <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse" />
                  <span className="font-medium text-gray-700">AI-Powered</span>
                </div>
                <div className="flex items-center space-x-3 px-4 py-3 bg-white/40 backdrop-blur-md rounded-lg shadow-sm">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                  <span className="font-medium text-gray-700">Real-time</span>
                </div>
                <div className="flex items-center space-x-3 px-4 py-3 bg-white/40 backdrop-blur-md rounded-lg shadow-sm">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse" />
                  <span className="font-medium text-gray-700">Accessible</span>
                </div>
              </div>
            </div>

            <div className="animate-fade-up relative">
              <div className="relative shadow-2xl rounded-2xl overflow-hidden hover:scale-105 transition-transform duration-500">
                <img 
                  src={heroImage} 
                  alt="AIRA AI Vision Interface" 
                  className="w-full rounded-2xl h-[350px] object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 px-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-purple-200 rounded-full opacity-20 animate-pulse-slow"></div>
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-blue-200 rounded-full opacity-20 animate-pulse-slow"></div>
        
        <div className="container mx-auto relative z-10">
          <div className="text-center mb-20">
            <div className="inline-block px-4 py-2 bg-blue-100 rounded-full text-blue-600 font-semibold text-sm mb-4">
              FEATURES
            </div>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-gray-900">Powerful Features</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Cutting-edge AI technology designed to enhance independence and confidence 
              for visually impaired individuals.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 mb-20">
            {features.map((feature, index) => (
              <Card key={index} className="p-8 text-center shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 border border-gray-100">
                <div className="mb-6 inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl shadow-sm">
                  <feature.icon className="w-10 h-10 text-blue-600" />
                </div>
                <h3 className="text-xl font-bold mb-3 text-gray-900">{feature.title}</h3>
                <p className="text-gray-600 leading-relaxed">{feature.description}</p>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map((stat, idx) => (
              <Card key={idx} className="p-8 shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:scale-105 text-center border border-gray-100">
                <stat.icon className="w-10 h-10 text-blue-600 mx-auto mb-4" />
                <div className="text-4xl font-bold text-gray-900 mb-2">{stat.value}</div>
                <div className="text-gray-600 font-medium">{stat.label}</div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section (Simplified) */}
      <section id="contact" className="py-24 px-4 bg-gray-100 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-purple-200 rounded-full opacity-20 animate-pulse-slow"></div>
        <div className="absolute bottom-0 left-0 w-72 h-72 bg-pink-200 rounded-full opacity-20 animate-pulse-slow"></div>
        
        <div className="container mx-auto relative z-10 text-center">
          <div className="inline-block px-4 py-2 bg-green-100 rounded-full text-green-600 font-semibold text-sm mb-4">
            CONTACT US
          </div>
          <h2 className="text-4xl md:text-5xl font-bold mb-6 text-gray-900">Get In Touch</h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-12 leading-relaxed">
            Reach out to our team directly for any questions or collaboration.
          </p>

          <div className="grid lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
            <Card className="p-8 shadow-xl hover:shadow-2xl transition-all duration-300 flex items-start space-x-6">
              <div className="flex-shrink-0 w-14 h-14 bg-blue-100 rounded-xl flex items-center justify-center">
                <Mail className="w-7 h-7 text-blue-600" />
              </div>
              <div>
                <h4 className="font-bold text-lg text-gray-900 mb-1">Email</h4>
                <p className="text-gray-600">airasupport@gmail.com</p>
                <p className="text-sm text-gray-500 mt-1">We'll respond within 24 hours</p>
              </div>
            </Card>

            <Card className="p-8 shadow-xl hover:shadow-2xl transition-all duration-300 flex items-start space-x-6">
              <div className="flex-shrink-0 w-14 h-14 bg-green-100 rounded-xl flex items-center justify-center">
                <Phone className="w-7 h-7 text-green-600" />
              </div>
              <div>
                <h4 className="font-bold text-lg text-gray-900 mb-1">Phone</h4>
                <p className="text-gray-600">+91 8465837286</p>
                <p className="text-sm text-gray-500 mt-1">Mon-Fri from 9am to 6pm</p>
              </div>
            </Card>

            <Card className="p-8 shadow-xl hover:shadow-2xl transition-all duration-300 flex items-start space-x-6">
              <div className="flex-shrink-0 w-14 h-14 bg-purple-100 rounded-xl flex items-center justify-center">
                <MapPin className="w-7 h-7 text-purple-600" />
              </div>
              <div>
                <h4 className="font-bold text-lg text-gray-900 mb-1">Office</h4>
                <p className="text-gray-600">Chennai, Tamil Nadu</p>
                <p className="text-sm text-gray-500 mt-1">India</p>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-12 px-4">
        <div className="container mx-auto">
          <div className="grid md:grid-cols-4 gap-12 mb-12">
            <div className="md:col-span-2">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
                  <Eye className="w-6 h-6 text-white" />
                </div>
                <span className="text-2xl font-bold text-gray-900">AIRA</span>
              </div>
              <p className="text-gray-600 mb-6 max-w-md leading-relaxed">
                Empowering independence through AI vision technology. Making the world more accessible, one innovation at a time.
              </p>
              <div className="flex space-x-4">
                <a href="#" className="w-10 h-10 bg-gray-100 hover:bg-blue-600 rounded-lg flex items-center justify-center text-gray-600 hover:text-white transition-all">
                  <Twitter className="w-5 h-5" />
                </a>
                <a href="#" className="w-10 h-10 bg-gray-100 hover:bg-blue-600 rounded-lg flex items-center justify-center text-gray-600 hover:text-white transition-all">
                  <Linkedin className="w-5 h-5" />
                </a>
                <a href="#" className="w-10 h-10 bg-gray-100 hover:bg-blue-600 rounded-lg flex items-center justify-center text-gray-600 hover:text-white transition-all">
                  <Github className="w-5 h-5" />
                </a>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-gray-900 mb-4 text-lg">Product</h4>
              <ul className="space-y-3 text-gray-600">
                <li><a href="#features" className="hover:text-blue-600 transition-colors hover:underline">Features</a></li>
                <li><a href="#" className="hover:text-blue-600 transition-colors hover:underline">Pricing</a></li>
                <li><Link to="/login" className="hover:text-blue-600 transition-colors hover:underline">Sign Up</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-gray-900 mb-4 text-lg">Support</h4>
              <ul className="space-y-3 text-gray-600">
                <li><a href="#contact" className="hover:text-blue-600 transition-colors hover:underline">Contact</a></li>
                <li><a href="#" className="hover:text-blue-600 transition-colors hover:underline">Documentation</a></li>
                <li><a href="#" className="hover:text-blue-600 transition-colors hover:underline">Privacy Policy</a></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-200 pt-8 flex flex-col md:flex-row justify-between items-center">
            <p className="text-gray-600 text-sm">© 2025 AIRA. All rights reserved.</p>
            <p className="text-gray-600 text-sm mt-4 md:mt-0">Made with care</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
