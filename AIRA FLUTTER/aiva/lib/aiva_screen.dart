import 'package:flutter/material.dart';
import 'dart:convert';
import 'dart:async';
import 'dart:typed_data';
import 'package:http/http.dart' as http;
import 'package:flutter_tts/flutter_tts.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:geolocator/geolocator.dart';
import 'package:geocoding/geocoding.dart';
import 'package:speech_to_text/speech_to_text.dart' as stt;

class AivaScreen extends StatefulWidget {
  const AivaScreen({Key? key}) : super(key: key);

  @override
  State<AivaScreen> createState() => _AivaScreenState();
}

class _AivaScreenState extends State<AivaScreen> with TickerProviderStateMixin {
  late FlutterTts _flutterTts;
  late stt.SpeechToText _speechToText;
  bool _isProcessing = false;
  bool _isListening = false;
  Timer? _periodicTimer;
  Timer? _storeTimer;
  String _statusText = 'AI Vision Active';
  String _spokenText = '';
  Uint8List? _latestFrame;
  late AnimationController _micAnimationController;
  Timer? _restartListeningTimer;

  static const String ESP_URL = 'http://10.113.31.177/capture';
  static const String BACKEND_URL = 'http://10.113.31.53:5000';

  final Map<String, String> _commands = {
    'add face': 'add face',
    'detect faces': 'detect faces',
    'detect face': 'detect faces',
    'scan text': 'scan data',
    'scan data': 'scan data',
    "what's there": "what's there",
    "what is there": "what's there",
    'whats there': "what's there",
    'look around': 'look around',
    'pause vision': 'pause vision',
    'stop vision': 'pause vision',
  };

  @override
  void initState() {
    super.initState();
    _initializeTts();
    _initializeSpeechToText();
    _startFetchingFrames();
    _startPeriodicScanning();
    _startStoringFrames();
    _startLocationTracking();

    _micAnimationController = AnimationController(
      duration: const Duration(milliseconds: 600),
      vsync: this,
    );

    // Auto-start continuous listening
    Future.delayed(const Duration(seconds: 1), () {
      _startContinuousListening();
    });
  }

  // ==================== Speech-to-Text Initialization ====================
  Future<void> _initializeSpeechToText() async {
    _speechToText = stt.SpeechToText();
    bool available = await _speechToText.initialize(
      onError: (error) {
        debugPrint('Speech recognition error: $error');
        setState(() {
          _spokenText = '⚠️ Error - Restarting...';
        });
        _scheduleListeningRestart();
      },
      onStatus: (status) {
        debugPrint('Speech recognition status: $status');
        if (status == 'done' || status == 'notListening') {
          _scheduleListeningRestart();
        }
      },
    );

    if (!available) {
      debugPrint('Speech recognition not available');
      _speak('Speech recognition not available on this device');
    }
  }

  // ==================== Always-On Listening (No Wake Word) ====================
  Future<void> _startContinuousListening() async {
    if (!_speechToText.isAvailable) {
      _speak('Speech recognition not available');
      return;
    }

    if (_isListening) {
      await _speechToText.stop();
      await Future.delayed(const Duration(milliseconds: 300));
    }

    try {
      setState(() {
        _isListening = true;
        _spokenText = '🎤 Ready - Listening for commands...';
      });

      await _speechToText.listen(
        onResult: (result) {
          String spokenWords = result.recognizedWords;

          // Always display what's being spoken in real-time
          setState(() {
            if (spokenWords.isEmpty) {
              _spokenText = '🎤 Listening...';
            } else {
              _spokenText = '🗣️ "$spokenWords"';
            }
          });

          debugPrint('📢 Heard: $spokenWords');

          // Process command directly (no wake word needed)
          if (spokenWords.isNotEmpty) {
            _processVoiceCommand(spokenWords);
          }
        },
        listenMode: stt.ListenMode.dictation,
        localeId: 'en_US',
        cancelOnError: false,
        partialResults: true,
        listenFor: const Duration(seconds: 30),
        pauseFor: const Duration(seconds: 3),
      );

      _micAnimationController.repeat(reverse: true);
    } catch (e) {
      debugPrint('Error starting listening: $e');
      setState(() {
        _spokenText = '⚠️ Error - Restarting...';
      });
      _scheduleListeningRestart();
    }
  }

  void _scheduleListeningRestart() {
    _restartListeningTimer?.cancel();
    _restartListeningTimer = Timer(const Duration(seconds: 1), () {
      if (mounted && !_isProcessing) {
        debugPrint('🔄 Restarting listening...');
        _startContinuousListening();
      }
    });
  }

  void _processVoiceCommand(String text) {
    String cleanText = text.toLowerCase().trim();
    debugPrint('🎤 Processing: $cleanText');

    String? matchedCommand;
    String? extractedName;

    // Check for "add face [name]"
    if (cleanText.contains('add face')) {
      matchedCommand = 'add face';
      extractedName = cleanText.replaceAll('add face', '').trim();
      if (extractedName.isEmpty) extractedName = null;

      // Show what was detected
      setState(() {
        _spokenText =
            '✓ Detected: "Add Face${extractedName != null ? ' - $extractedName' : ''}"';
      });
    } else {
      // Check other commands
      for (var entry in _commands.entries) {
        if (cleanText.contains(entry.key)) {
          matchedCommand = entry.value;
          setState(() {
            _spokenText = '✓ Detected: "${entry.key}"';
          });
          break;
        }
      }
    }

    if (matchedCommand != null) {
      debugPrint('✅ Executing: $matchedCommand');

      setState(() {
        _spokenText = '⚡ Executing: $matchedCommand';
      });

      // Stop listening during processing
      _speechToText.stop();
      setState(() => _isListening = false);
      _micAnimationController.stop();

      if (matchedCommand == 'add face') {
        if (extractedName != null && extractedName.isNotEmpty) {
          _sendFrameToBackend('add face', name: extractedName);
        } else {
          _showAddFaceDialogFromVoice('');
        }
      } else {
        _sendFrameToBackend(matchedCommand);
      }
    }
  }

  // ==================== Location Tracking ====================
  Future<void> _startLocationTracking() async {
    bool serviceEnabled = await Geolocator.isLocationServiceEnabled();
    if (!serviceEnabled) {
      debugPrint('Location services are disabled.');
      return;
    }

    LocationPermission permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
      if (permission == LocationPermission.denied) {
        debugPrint('Location permissions are denied');
        return;
      }
    }

    if (permission == LocationPermission.deniedForever) {
      debugPrint('Location permissions are permanently denied.');
      return;
    }

    Timer.periodic(const Duration(minutes: 5), (timer) async {
      try {
        Position position = await Geolocator.getCurrentPosition(
          desiredAccuracy: LocationAccuracy.high,
        );

        List<Placemark> placemarks = await placemarkFromCoordinates(
          position.latitude,
          position.longitude,
        );

        String address = placemarks.isNotEmpty
            ? "${placemarks.first.street}, ${placemarks.first.locality}, ${placemarks.first.country}"
            : "Unknown location";

        await _storeUserLocation(
          position.latitude,
          position.longitude,
          address,
        );
        debugPrint("📍 Location saved: $address");
      } catch (e) {
        debugPrint("❌ Error fetching location: $e");
      }
    });
  }

  Future<void> _storeUserLocation(
    double lat,
    double lng,
    String address,
  ) async {
    try {
      User? currentUser = FirebaseAuth.instance.currentUser;
      if (currentUser == null) return;

      String userId = currentUser.uid;
      CollectionReference locations = FirebaseFirestore.instance
          .collection("users")
          .doc(userId)
          .collection("locations");

      await locations.add({
        "latitude": lat,
        "longitude": lng,
        "address": address,
        "timestamp": FieldValue.serverTimestamp(),
      });

      QuerySnapshot snapshot = await locations
          .orderBy("timestamp", descending: false)
          .get();
      if (snapshot.docs.length > 20) {
        for (int i = 0; i < snapshot.docs.length - 20; i++) {
          await snapshot.docs[i].reference.delete();
        }
      }
    } catch (e) {
      debugPrint("Firestore location store error: $e");
    }
  }

  // ==================== Initialize TTS ====================
  Future<void> _initializeTts() async {
    _flutterTts = FlutterTts();
    await _flutterTts.setLanguage("en-US");
    await _flutterTts.setSpeechRate(0.5);
    await _flutterTts.setVolume(1.0);
    await _flutterTts.setPitch(1.0);
  }

  Future<void> _speak(String text) async {
    if (text.isNotEmpty) await _flutterTts.speak(text);
  }

  // ==================== ESP CAM Frame Fetching ====================
  void _startFetchingFrames() {
    Timer.periodic(const Duration(seconds: 1), (timer) async {
      try {
        final response = await http
            .get(Uri.parse(ESP_URL))
            .timeout(const Duration(seconds: 4));
        if (response.statusCode == 200) {
          setState(() {
            _latestFrame = response.bodyBytes;
          });
        }
      } catch (e) {
        debugPrint("⚠️ ESP fetch failed: $e");
      }
    });
  }

  // ==================== Periodic Scan ====================
  void _startPeriodicScanning() {
    _periodicTimer = Timer.periodic(const Duration(seconds: 4), (timer) {
      _fetchLatestScanResult();
    });
  }

  Future<void> _fetchLatestScanResult() async {
    try {
      final response = await http.get(
        Uri.parse('$BACKEND_URL/get_scan_result'),
      );
      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        String scanResult = data['latest_scan'] ?? '';
        if (scanResult.isNotEmpty) {
          _speak(scanResult);
          await _storeUserInteraction("Periodic Scan", "Auto scan", scanResult);
        }
      }
    } catch (e) {
      debugPrint('Error fetching scan result: $e');
    }
  }

  // ==================== Store Frames ====================
  void _startStoringFrames() {
    _storeTimer = Timer.periodic(const Duration(seconds: 5), (timer) async {
      if (_latestFrame != null) {
        await _storeFrame(_latestFrame!);
      }
    });
  }

  Future<void> _storeFrame(Uint8List frame) async {
    try {
      User? currentUser = FirebaseAuth.instance.currentUser;
      if (currentUser == null) return;

      String userId = currentUser.uid;
      CollectionReference frames = FirebaseFirestore.instance
          .collection("users")
          .doc(userId)
          .collection("frames");

      String base64Image = base64Encode(frame);

      await frames.add({
        "image": base64Image,
        "timestamp": FieldValue.serverTimestamp(),
      });

      QuerySnapshot snapshot = await frames
          .orderBy("timestamp", descending: false)
          .get();
      int total = snapshot.docs.length;
      if (total > 50) {
        int excess = total - 50;
        for (int i = 0; i < excess; i++) {
          await snapshot.docs[i].reference.delete();
        }
      }
    } catch (e) {
      debugPrint("Firestore store frame error: $e");
    }
  }

  // ==================== Store User Interaction ====================
  Future<void> _storeUserInteraction(
    String feature,
    String input,
    String output,
  ) async {
    try {
      User? currentUser = FirebaseAuth.instance.currentUser;
      if (currentUser == null) return;

      String userId = currentUser.uid;
      CollectionReference interactions = FirebaseFirestore.instance
          .collection("users")
          .doc(userId)
          .collection("interactions");

      await interactions.add({
        "feature": feature,
        "input": input,
        "output": output,
        "timestamp": FieldValue.serverTimestamp(),
      });

      QuerySnapshot snapshot = await interactions
          .orderBy("timestamp", descending: false)
          .get();
      int total = snapshot.docs.length;
      if (total > 50) {
        int excess = total - 50;
        for (int i = 0; i < excess; i++) {
          await snapshot.docs[i].reference.delete();
        }
      }
    } catch (e) {
      debugPrint("Firestore error: $e");
    }
  }

  @override
  void dispose() {
    _flutterTts.stop();
    _periodicTimer?.cancel();
    _storeTimer?.cancel();
    _restartListeningTimer?.cancel();
    _speechToText.stop();
    _micAnimationController.dispose();
    super.dispose();
  }

  // ==================== Send Frame to Backend ====================
  Future<void> _sendFrameToBackend(String command, {String? name}) async {
    if (_isProcessing) return;
    if (_latestFrame == null) {
      _speak('No image from ESP camera.');
      setState(() => _statusText = 'No camera feed');
      _scheduleListeningRestart();
      return;
    }

    setState(() {
      _isProcessing = true;
      _statusText = 'Processing $command...';
      _spokenText = 'Processing $command...';
    });

    try {
      String base64Image = base64Encode(_latestFrame!);

      debugPrint('📤 Sending to backend: command=$command, name=$name');

      final response = await http
          .post(
            Uri.parse('$BACKEND_URL/process_frame'),
            headers: {'Content-Type': 'application/json'},
            body: json.encode({
              'frame': 'data:image/jpeg;base64,$base64Image',
              'cmd': command,
              'name': name ?? '',
            }),
          )
          .timeout(const Duration(seconds: 10));

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        String responseText = data['response'] ?? 'No response';
        debugPrint('✅ Backend response: $responseText');

        _speak(responseText);
        await _storeUserInteraction(command, name ?? "command", responseText);

        setState(() {
          _statusText = responseText;
          _spokenText = '✅ Done: $responseText';
        });
      } else {
        debugPrint('❌ Server error: ${response.statusCode}');
        _speak('Server error occurred');
        setState(() {
          _statusText = 'Server error';
          _spokenText = '❌ Server error';
        });
      }
    } catch (e) {
      debugPrint('❌ Error sending frame: $e');
      _speak('Failed to connect to server');
      setState(() {
        _statusText = 'Connection failed';
        _spokenText = '❌ Connection failed';
      });
    } finally {
      setState(() => _isProcessing = false);
      // Resume listening after processing
      Future.delayed(const Duration(seconds: 2), () {
        if (mounted) {
          _startContinuousListening();
        }
      });
    }
  }

  // ==================== UI Dialogs ====================
  Future<void> _showAddFaceDialog() async {
    String? name;
    return showDialog<void>(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: const Text('Add New Face'),
          content: TextField(
            autofocus: true,
            decoration: const InputDecoration(
              hintText: 'Enter person\'s name',
              border: OutlineInputBorder(),
            ),
            onChanged: (value) => name = value,
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: () {
                Navigator.pop(context);
                if (name != null && name!.isNotEmpty) {
                  _sendFrameToBackend('add face', name: name);
                } else {
                  _speak('Please enter a valid name');
                }
              },
              child: const Text('Capture'),
            ),
          ],
        );
      },
    );
  }

  Future<void> _showAddFaceDialogFromVoice(String spokenName) async {
    String name = spokenName;
    return showDialog<void>(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: const Text('Add New Face'),
          content: TextField(
            controller: TextEditingController(text: name),
            decoration: const InputDecoration(
              hintText: 'Enter person\'s name',
              border: OutlineInputBorder(),
            ),
            onChanged: (value) => name = value,
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: () {
                Navigator.pop(context);
                if (name.isNotEmpty) {
                  _sendFrameToBackend('add face', name: name);
                } else {
                  _speak('Please enter a valid name');
                }
              },
              child: const Text('Capture'),
            ),
          ],
        );
      },
    );
  }

  void _logout(BuildContext context) async {
    await FirebaseAuth.instance.signOut();
    Navigator.pushNamedAndRemoveUntil(context, '/', (route) => false);
  }

  // ==================== Build Listening Indicator ====================
  Widget _buildListeningIndicator() {
    return Column(
      children: [
        AnimatedBuilder(
          animation: _micAnimationController,
          builder: (context, child) {
            return Container(
              height: 60,
              decoration: BoxDecoration(
                color: Colors.green.withOpacity(
                  0.1 + (_micAnimationController.value * 0.15),
                ),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(
                  color: Colors.green.withOpacity(
                    0.4 + (_micAnimationController.value * 0.4),
                  ),
                  width: 2,
                ),
              ),
              child: Center(
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(
                      Icons.mic,
                      color: Colors.green[700],
                      size: 22 + (_micAnimationController.value * 6),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        _spokenText.isNotEmpty ? _spokenText : 'Listening...',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                          color: Colors.green[800],
                        ),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        ),
        const SizedBox(height: 12),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.grey[50],
      appBar: AppBar(
        automaticallyImplyLeading: false,
        backgroundColor: Colors.white,
        elevation: 0,
        title: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: Colors.blue[50],
                borderRadius: BorderRadius.circular(8),
              ),
              child: Icon(Icons.balance, color: Colors.blue[700], size: 20),
            ),
            const SizedBox(width: 12),
            const Text(
              'AIVA',
              style: TextStyle(
                color: Colors.black,
                fontSize: 20,
                fontWeight: FontWeight.bold,
              ),
            ),
          ],
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 16),
            child: TextButton.icon(
              onPressed: () => _logout(context),
              icon: const Icon(Icons.logout, color: Colors.red),
              label: const Text('Logout', style: TextStyle(color: Colors.red)),
            ),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // 🔹 ESP-CAM Live Snapshot
            Container(
              height: 300,
              width: double.infinity,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(16),
                color: Colors.black,
              ),
              child: _latestFrame != null
                  ? ClipRRect(
                      borderRadius: BorderRadius.circular(16),
                      child: Image.memory(_latestFrame!, fit: BoxFit.cover),
                    )
                  : const Center(
                      child: CircularProgressIndicator(color: Colors.white),
                    ),
            ),
            const SizedBox(height: 20),

            // 🔹 Status
            Row(
              children: [
                Container(
                  width: 10,
                  height: 10,
                  decoration: BoxDecoration(
                    color: _isProcessing ? Colors.orange : Colors.green,
                    shape: BoxShape.circle,
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    _statusText,
                    style: const TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w500,
                    ),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),

            // 🔹 Always-On Listening Indicator
            _buildListeningIndicator(),

            // 🔹 Real-time Speech Display
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: Colors.grey[300]!),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withOpacity(0.05),
                    blurRadius: 10,
                    offset: const Offset(0, 2),
                  ),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(
                        _isListening ? Icons.hearing : Icons.hearing_disabled,
                        color: _isListening ? Colors.green[700] : Colors.grey,
                        size: 20,
                      ),
                      const SizedBox(width: 8),
                      Text(
                        _isListening ? 'Listening Active' : 'Not Listening',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.bold,
                          color: _isListening ? Colors.green[700] : Colors.grey,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    _spokenText,
                    style: TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w500,
                      color: Colors.grey[800],
                      height: 1.4,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // 🔹 Command Info
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: Colors.blue[50],
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: Colors.blue[200]!),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(
                        Icons.info_outline,
                        color: Colors.blue[700],
                        size: 18,
                      ),
                      const SizedBox(width: 8),
                      Text(
                        'Voice Commands (No Wake Word)',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.bold,
                          color: Colors.blue[900],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'Just say:\n• Add Face [name]\n• Detect Faces\n• Scan Text\n• What\'s There\n• Look Around\n• Pause Vision',
                    style: TextStyle(
                      fontSize: 12,
                      color: Colors.blue[800],
                      height: 1.4,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),

            // 🔹 Action Buttons
            _buildButtonRow([
              _ActionButton(
                icon: Icons.person_add_outlined,
                label: 'Add Face',
                onTap: _showAddFaceDialog,
              ),
              _ActionButton(
                icon: Icons.face_outlined,
                label: 'Detect Faces',
                onTap: () => _sendFrameToBackend('detect faces'),
              ),
            ]),
            const SizedBox(height: 12),
            _buildButtonRow([
              _ActionButton(
                icon: Icons.text_fields,
                label: 'Scan Text',
                onTap: () => _sendFrameToBackend('scan data'),
              ),
              _ActionButton(
                icon: Icons.eco_outlined,
                label: "What's There",
                onTap: () => _sendFrameToBackend("what's there"),
              ),
            ]),
            const SizedBox(height: 12),
            _buildButtonRow([
              _ActionButton(
                icon: Icons.landscape_outlined,
                label: 'Look Around',
                onTap: () => _sendFrameToBackend('look around'),
              ),
              _ActionButton(
                icon: Icons.pause_circle_outline,
                label: 'Pause Vision',
                onTap: () => _sendFrameToBackend('pause vision'),
              ),
            ]),
          ],
        ),
      ),
    );
  }

  Widget _buildButtonRow(List<_ActionButton> buttons) {
    return Row(
      children: [
        Expanded(child: buttons[0]),
        const SizedBox(width: 12),
        Expanded(child: buttons[1]),
      ],
    );
  }
}

class _ActionButton extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  const _ActionButton({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.blue[500],
      borderRadius: BorderRadius.circular(12),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 16),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, color: Colors.white, size: 20),
              const SizedBox(width: 8),
              Text(
                label,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 15,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
