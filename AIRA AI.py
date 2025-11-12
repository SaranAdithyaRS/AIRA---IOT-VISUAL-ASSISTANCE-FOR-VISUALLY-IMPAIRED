from flask import Flask, request, jsonify
import cv2
import numpy as np
from ultralytics import YOLO
from collections import Counter
import base64
import os
import threading
import time
from flask_cors import CORS
import easyocr  

# ---------------- CONFIG ----------------
DATASET_DIR = "faces_dataset"
TRAINER_FILE = "trainer.yml"
LABELS_FILE = "labels.npy"

os.makedirs(DATASET_DIR, exist_ok=True)

# ---------------- MODELS ----------------
model = YOLO("yolov8n.pt")
reader = easyocr.Reader(['en'])  

# ---------------- HAAR CASCADES ----------------
face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
smile_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_smile.xml")
eye_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_eye.xml")

# ---------------- FLASK ----------------
app = Flask(__name__)
CORS(app)

# ---------------- UTILITIES ----------------
def pluralize(word, count):
    if count == 1: return word
    if word.endswith('y') and word[-2] not in 'aeiou': return word[:-1] + 'ies'
    elif word.endswith(('s','x','z','ch','sh')): return word + 'es'
    else: return word + 's'

def detect_objects(frame, descriptive=False):
    results = model(frame, verbose=False)
    detected = []
    if results[0].boxes is not None:
        detected = [model.names[int(box.cls)] for box in results[0].boxes]
        if detected:
            counter = Counter(detected)
            descriptions = [f"{count} {pluralize(name,count)}" for name,count in counter.items()]
            if descriptive:
                return "In your environment, I see " + ", ".join(descriptions)
            return "I see " + ", ".join(descriptions)
    return "I don't see any recognizable objects"

# ✅ NEW OCR FUNCTION (replaces old OCR API)
def ocr_space_frame(frame):
    try:
        results = reader.readtext(frame)
        text = " ".join([res[1] for res in results])
        return text.strip() or "No text detected"
    except Exception as e:
        return f"OCR failed: {str(e)}"

# ---------------- FACE FUNCTIONS ----------------
last_announced = set()
env_scan_active = False
env_scan_frame = None
latest_scan_result = ""
scan_lock = threading.Lock()

def save_face(frame, name):
    if not name:
        return "No name provided"
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    faces = face_cascade.detectMultiScale(gray, 1.3, 5)
    if len(faces) == 0:
        return "No face detected in the frame"

    person_dir = os.path.join(DATASET_DIR, name)
    os.makedirs(person_dir, exist_ok=True)
    count = len(os.listdir(person_dir))

    for (x, y, w, h) in faces:
        face_img = cv2.resize(gray[y:y+h, x:x+w], (100,100))
        cv2.imwrite(os.path.join(person_dir, f"{count}.png"), face_img)
        count += 1

    train_recognizer()
    return f"Face saved successfully for {name}. You can add more images or start detecting."

def train_recognizer():
    recognizer = cv2.face.LBPHFaceRecognizer_create()
    faces, ids = [], []
    label_map, current_id = {}, 0

    for person in os.listdir(DATASET_DIR):
        person_dir = os.path.join(DATASET_DIR, person)
        if os.path.isdir(person_dir):
            if person not in label_map:
                label_map[person] = current_id
                current_id += 1
            for img_name in os.listdir(person_dir):
                img_path = os.path.join(person_dir, img_name)
                img = cv2.imread(img_path, cv2.IMREAD_GRAYSCALE)
                if img is not None:
                    faces.append(img)
                    ids.append(label_map[person])

    if faces:
        recognizer.train(faces, np.array(ids))
        recognizer.save(TRAINER_FILE)
        np.save(LABELS_FILE, label_map)
        print(f"Trained recognizer with {len(faces)} faces")

def estimate_emotion(face_gray, coords):
    x, y, w, h = coords
    roi = face_gray[y:y+h, x:x+w]
    smiles = smile_cascade.detectMultiScale(roi, scaleFactor=1.7, minNeighbors=22)
    eyes = eye_cascade.detectMultiScale(roi)
    if len(smiles) > 0: return "Happy"
    elif len(eyes) > 0: return "Neutral"
    else: return "Sad"

def detect_faces(frame):
    if not os.path.exists(TRAINER_FILE):
        return [], "No trained faces found. Please add faces first."

    recognizer = cv2.face.LBPHFaceRecognizer_create()
    recognizer.read(TRAINER_FILE)
    labels = np.load(LABELS_FILE, allow_pickle=True).item()
    label_map = {v:k for k,v in labels.items()}

    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    faces_detected = []
    current_names = set()
    faces = face_cascade.detectMultiScale(gray, 1.3, 5)

    for (x, y, w, h) in faces:
        roi = cv2.resize(gray[y:y+h, x:x+w], (100,100))
        id_, conf = recognizer.predict(roi)
        name = label_map.get(id_, "Unknown") if conf < 80 else "Unknown"
        emotion = estimate_emotion(gray, (x,y,w,h))
        if name != "Unknown":
            faces_detected.append({"name": name, "emotion": emotion})
            current_names.add(name)

    global last_announced
    new_faces = current_names - last_announced
    last_announced.update(new_faces)

    disappeared = last_announced - current_names
    for d in disappeared:
        last_announced.discard(d)

    return faces_detected, None

def environment_scan_loop():
    global env_scan_active, env_scan_frame, latest_scan_result
    last_announcement_time = 0
    while True:
        time.sleep(1)
        if env_scan_active and env_scan_frame is not None:
            current_time = time.time()
            if last_announcement_time == 0 or current_time - last_announcement_time >= 10:
                with scan_lock:
                    latest_scan_result = detect_objects(env_scan_frame, descriptive=True)
                    print("[ENV SCAN]", latest_scan_result)
                last_announcement_time = current_time

def look_around_periodic(frame):
    global env_scan_frame
    with scan_lock:
        env_scan_frame = frame.copy()

threading.Thread(target=environment_scan_loop, daemon=True).start()

# ---------------- ROUTES ----------------
@app.route('/process_frame', methods=['POST'])
def process_frame():
    global env_scan_active, latest_scan_result
    data = request.json
    image_b64 = data.get('frame', '')
    command = data.get('cmd', '').lower()
    name = data.get('name', '')

    try:
        if ',' in image_b64:
            image_b64 = image_b64.split(',')[1]
        img_bytes = base64.b64decode(image_b64)
        np_arr = np.frombuffer(img_bytes, np.uint8)
        frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
        if frame is None:
            return jsonify({"response": "Failed to decode image"})
    except Exception as e:
        return jsonify({"response": f"Failed to decode frame: {str(e)}"})

    response_text = ""

    if "add face" in command:
        response_text = save_face(frame, name)
    elif "train faces" in command:
        train_recognizer()
        response_text = "Faces trained successfully."
    elif "scan data" in command or "scan text" in command:
        response_text = ocr_space_frame(frame)
    elif "what's there" in command or "what is there" in command:
        response_text = detect_objects(frame, descriptive=False)
    elif "look around" in command:
        response_text = "Environment scanning started. I will update you every 10 seconds."

        threading.Thread(target=lambda: (
            time.sleep(5),  # wait 5 sec before detection
            globals().update(env_scan_active=True),
            look_around_periodic(frame),
            scan_lock.acquire(),
            globals().update(latest_scan_result=detect_objects(frame, descriptive=True)),
            print("[ENV SCAN] Started after 5s delay"),
            scan_lock.release()
        ), daemon=True).start()


    elif "pause vision" in command or "stop" in command:
        env_scan_active = False
        with scan_lock:
            latest_scan_result = ""
        response_text = "Environment detection paused."
    elif "detect faces" in command or "detect face" in command:
        faces, error = detect_faces(frame)
        if error:
            response_text = error
        elif faces:
            descriptions = [f"I found {f['name']}, they look {f['emotion']}" for f in faces]
            response_text = ". ".join(descriptions) + "."
        else:
            response_text = "No familiar faces detected."
    else:
        response_text = "Command not recognized. Please try again."

    return jsonify({"response": response_text})

@app.route('/get_scan_result', methods=['GET'])
def get_scan_result():
    global latest_scan_result
    with scan_lock:
        result = latest_scan_result
        latest_scan_result = ""
    return jsonify({"latest_scan": result})

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "running", "message": "Backend is operational"})

if __name__ == "__main__":
    print("=" * 50)
    print("🚀 AIRA Backend Server Starting...")
    print("=" * 50)
    print(f"📁 Dataset Directory: {DATASET_DIR}")
    print(f"🤖 YOLO Model: Loaded")
    print(f"🧠 OCR: EasyOCR Ready")
    print(f"👤 Face Recognition: Ready")
    print("=" * 50)
    print("💡 Server running on http://0.0.0.0:5000")
    print("=" * 50)
    app.run(debug=True, host="0.0.0.0", port=5000, threaded=True)

