import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'aiva_screen.dart';

class AuthScreen extends StatefulWidget {
  const AuthScreen({super.key});

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> with SingleTickerProviderStateMixin {
  bool isSignIn = true;
  bool isLoading = false;
  bool isPasswordVisible = false;

  final TextEditingController usernameController = TextEditingController();
  final TextEditingController emailController = TextEditingController();
  final TextEditingController passwordController = TextEditingController();

  final FirebaseAuth _auth = FirebaseAuth.instance;

  String? emailError;
  String? passwordError;
  String? usernameError;

  late AnimationController _animationController;
  late Animation<double> _fadeAnimation;

  @override
  void initState() {
    super.initState();
    _animationController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 300),
    );
    _fadeAnimation = CurvedAnimation(
      parent: _animationController,
      curve: Curves.easeInOut,
    );
    _animationController.forward();
  }

  @override
  void dispose() {
    _animationController.dispose();
    usernameController.dispose();
    emailController.dispose();
    passwordController.dispose();
    super.dispose();
  }

  void toggleForm() {
    setState(() {
      isSignIn = !isSignIn;
      usernameController.clear();
      emailController.clear();
      passwordController.clear();
      emailError = null;
      passwordError = null;
      usernameError = null;
    });
    _animationController.reset();
    _animationController.forward();
  }

  bool validateInputs() {
    setState(() {
      emailError = null;
      passwordError = null;
      usernameError = null;
    });

    bool isValid = true;

    if (!isSignIn && usernameController.text.trim().isEmpty) {
      setState(() {
        usernameError = 'Username is required';
      });
      isValid = false;
    }

    final email = emailController.text.trim();
    if (email.isEmpty) {
      setState(() {
        emailError = 'Email is required';
      });
      isValid = false;
    } else if (!RegExp(r'^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$').hasMatch(email)) {
      setState(() {
        emailError = 'Please enter a valid email';
      });
      isValid = false;
    }

    final password = passwordController.text;
    if (password.isEmpty) {
      setState(() {
        passwordError = 'Password is required';
      });
      isValid = false;
    } else if (password.length < 6) {
      setState(() {
        passwordError = 'Password must be at least 6 characters';
      });
      isValid = false;
    }

    return isValid;
  }

  Future<void> handleAuth() async {
    if (!validateInputs()) return;

    setState(() {
      isLoading = true;
    });

    final email = emailController.text.trim();
    final password = passwordController.text.trim();
    final username = usernameController.text.trim();

    try {
      if (isSignIn) {
        await _auth.signInWithEmailAndPassword(email: email, password: password);
        _showSuccessMessage('Welcome back!');
      } else {
        UserCredential userCredential =
            await _auth.createUserWithEmailAndPassword(email: email, password: password);
        if (username.isNotEmpty) {
          await userCredential.user?.updateDisplayName(username);
        }
        _showSuccessMessage('Account created successfully!');
      }

      await Future.delayed(const Duration(milliseconds: 500));

      if (mounted) {
        Navigator.pushReplacement(
          context,
          MaterialPageRoute(builder: (context) => const AivaScreen()),
        );
      }
    } on FirebaseAuthException catch (e) {
      String message = '';
      IconData icon = Icons.error_outline;

      switch (e.code) {
        case 'user-not-found':
          message = 'No account found with this email';
          icon = Icons.person_off_outlined;
          emailError = 'User not found';
          break;
        case 'wrong-password':
          message = 'Incorrect password. Please try again';
          icon = Icons.lock_outline;
          passwordError = 'Wrong password';
          break;
        case 'email-already-in-use':
          message = 'This email is already registered';
          icon = Icons.email_outlined;
          emailError = 'Email already in use';
          break;
        case 'weak-password':
          message = 'Password should be at least 6 characters';
          icon = Icons.security_outlined;
          passwordError = 'Weak password';
          break;
        case 'invalid-email':
          message = 'Invalid email format';
          icon = Icons.alternate_email;
          emailError = 'Invalid email';
          break;
        case 'network-request-failed':
          message = 'Network error. Check your connection';
          icon = Icons.wifi_off_outlined;
          break;
        default:
          message = e.message ?? 'Authentication error occurred';
      }

      _showErrorSnackBar(message, icon);
      setState(() {});
    } catch (e) {
      _showErrorSnackBar('An unexpected error occurred', Icons.error_outline);
    } finally {
      if (mounted) {
        setState(() {
          isLoading = false;
        });
      }
    }
  }

  void _showErrorSnackBar(String message, IconData icon) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Row(
          children: [
            Icon(icon, color: Colors.white, size: 20),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                message,
                style: const TextStyle(fontSize: 14),
              ),
            ),
          ],
        ),
        backgroundColor: const Color(0xFFE53E3E),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        margin: const EdgeInsets.all(16),
        duration: const Duration(seconds: 4),
      ),
    );
  }

  void _showSuccessMessage(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Row(
          children: [
            const Icon(Icons.check_circle_outline, color: Colors.white, size: 20),
            const SizedBox(width: 12),
            Text(message, style: const TextStyle(fontSize: 14)),
          ],
        ),
        backgroundColor: const Color(0xFF38A169),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        margin: const EdgeInsets.all(16),
        duration: const Duration(seconds: 2),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: Stack(
          children: [
            // Background circles
            Positioned(
              top: -100,
              right: -100,
              child: Container(
                width: 300,
                height: 300,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: const Color(0xFF5B4BFF).withOpacity(0.03),
                ),
              ),
            ),
            Positioned(
              bottom: -150,
              left: -150,
              child: Container(
                width: 400,
                height: 400,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: const Color(0xFF5B4BFF).withOpacity(0.02),
                ),
              ),
            ),

            Center(
              child: SingleChildScrollView(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 32.0),
                  child: FadeTransition(
                    opacity: _fadeAnimation,
                    child: _buildAuthForm(),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildAuthForm() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        // Back button
        Align(
          alignment: Alignment.centerLeft,
          child: IconButton(
            onPressed: () => Navigator.pop(context),
            icon: const Icon(Icons.arrow_back_rounded),
            iconSize: 28,
          ),
        ),
        const SizedBox(height: 20),

        // Icon
        Container(
          width: 80,
          height: 80,
          decoration: BoxDecoration(
            color: const Color(0xFF5B4BFF).withOpacity(0.08),
            shape: BoxShape.circle,
          ),
          child: Center(
            child: Container(
              width: 60,
              height: 60,
              decoration: const BoxDecoration(
                color: Color(0xFF5B4BFF),
                shape: BoxShape.circle,
              ),
              child: Icon(
                isSignIn ? Icons.login_rounded : Icons.person_add_rounded,
                size: 30,
                color: Colors.white,
              ),
            ),
          ),
        ),

        const SizedBox(height: 24),

        const Text(
          "AIRA",
          style: TextStyle(
            fontSize: 40,
            fontWeight: FontWeight.w700,
            color: Color(0xFF1A1A1A),
            letterSpacing: 2.0,
          ),
        ),
        const SizedBox(height: 8),
        Text(
          isSignIn ? "Welcome back" : "Create your account",
          style: const TextStyle(
            fontSize: 16,
            color: Color(0xFF6B7280),
            fontWeight: FontWeight.w400,
          ),
        ),
        const SizedBox(height: 40),

        Container(
          padding: const EdgeInsets.all(28),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(20),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withOpacity(0.04),
                blurRadius: 20,
                offset: const Offset(0, 4),
              ),
            ],
            border: Border.all(
              color: const Color(0xFF5B4BFF).withOpacity(0.08),
              width: 1,
            ),
          ),
          child: Column(
            children: [
              if (!isSignIn)
                Column(
                  children: [
                    _buildTextField(
                      controller: usernameController,
                      label: "Username",
                      icon: Icons.person_outline,
                      errorText: usernameError,
                    ),
                    const SizedBox(height: 20),
                  ],
                ),
              _buildTextField(
                controller: emailController,
                label: "Email",
                icon: Icons.email_outlined,
                keyboardType: TextInputType.emailAddress,
                errorText: emailError,
              ),
              const SizedBox(height: 20),
              _buildTextField(
                controller: passwordController,
                label: "Password",
                icon: Icons.lock_outline,
                isPassword: true,
                errorText: passwordError,
              ),
              const SizedBox(height: 28),
              SizedBox(
                width: double.infinity,
                height: 56,
                child: ElevatedButton(
                  onPressed: isLoading ? null : handleAuth,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF5B4BFF),
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                    ),
                    elevation: 0,
                    disabledBackgroundColor: const Color(0xFF5B4BFF).withOpacity(0.6),
                  ),
                  child: isLoading
                      ? const SizedBox(
                          height: 24,
                          width: 24,
                          child: CircularProgressIndicator(
                            color: Colors.white,
                            strokeWidth: 2.5,
                          ),
                        )
                      : Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(
                              isSignIn ? "Sign In" : "Sign Up",
                              style: const TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.w600,
                                letterSpacing: 0.5,
                              ),
                            ),
                            const SizedBox(width: 8),
                            const Icon(Icons.arrow_forward_rounded, size: 20),
                          ],
                        ),
                ),
              ),
              const SizedBox(height: 24),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text(
                    isSignIn ? "Don't have an account? " : "Already have an account? ",
                    style: const TextStyle(
                      color: Color(0xFF6B7280),
                      fontSize: 14,
                    ),
                  ),
                  GestureDetector(
                    onTap: isLoading ? null : toggleForm,
                    child: Text(
                      isSignIn ? "Sign Up" : "Sign In",
                      style: const TextStyle(
                        color: Color(0xFF5B4BFF),
                        fontWeight: FontWeight.w600,
                        fontSize: 14,
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 20),
        Text(
          "By continuing, you agree to our Terms & Privacy Policy",
          style: TextStyle(
            fontSize: 12,
            color: Colors.grey[500],
          ),
          textAlign: TextAlign.center,
        ),
        const SizedBox(height: 40),
      ],
    );
  }

  Widget _buildTextField({
    required TextEditingController controller,
    required String label,
    required IconData icon,
    bool isPassword = false,
    TextInputType? keyboardType,
    String? errorText,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        TextField(
          controller: controller,
          obscureText: isPassword && !isPasswordVisible,
          keyboardType: keyboardType,
          style: const TextStyle(fontSize: 16),
          decoration: InputDecoration(
            labelText: label,
            labelStyle: TextStyle(
              color: errorText != null ? const Color(0xFFE53E3E) : const Color(0xFF6B7280),
            ),
            prefixIcon: Icon(
              icon,
              color: errorText != null ? const Color(0xFFE53E3E) : const Color(0xFF5B4BFF),
              size: 22,
            ),
            suffixIcon: isPassword
                ? IconButton(
                    icon: Icon(
                      isPasswordVisible ? Icons.visibility_outlined : Icons.visibility_off_outlined,
                      color: const Color(0xFF6B7280),
                      size: 22,
                    ),
                    onPressed: () {
                      setState(() {
                        isPasswordVisible = !isPasswordVisible;
                      });
                    },
                  )
                : null,
            filled: true,
            fillColor: errorText != null
                ? const Color(0xFFE53E3E).withOpacity(0.05)
                : const Color(0xFF5B4BFF).withOpacity(0.03),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(14),
              borderSide: BorderSide.none,
            ),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(14),
              borderSide: BorderSide(
                color: errorText != null
                    ? const Color(0xFFE53E3E).withOpacity(0.3)
                    : const Color(0xFF5B4BFF).withOpacity(0.1),
                width: 1,
              ),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(14),
              borderSide: BorderSide(
                color: errorText != null ? const Color(0xFFE53E3E) : const Color(0xFF5B4BFF),
                width: 2,
              ),
            ),
            errorBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(14),
              borderSide: const BorderSide(
                color: Color(0xFFE53E3E),
                width: 1,
              ),
            ),
            focusedErrorBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(14),
              borderSide: const BorderSide(
                color: Color(0xFFE53E3E),
                width: 2,
              ),
            ),
            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
          ),
        ),
        if (errorText != null)
          Padding(
            padding: const EdgeInsets.only(top: 8, left: 16),
            child: Row(
              children: [
                const Icon(
                  Icons.error_outline,
                  size: 14,
                  color: Color(0xFFE53E3E),
                ),
                const SizedBox(width: 6),
                Text(
                  errorText,
                  style: const TextStyle(
                    color: Color(0xFFE53E3E),
                    fontSize: 12,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}
