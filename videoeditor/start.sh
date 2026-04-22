#!/bin/bash
# CapCut Automator 실행 스크립트

echo "========================================="
echo "  CapCut Automator 시작"
echo "========================================="

# 백엔드 의존성 설치 & 실행
echo ""
echo "[1/2] 백엔드 시작 중..."
cd backend
pip3 install -r requirements.txt -q
uvicorn main:app --reload --port 8000 &
BACKEND_PID=$!
echo "  백엔드 PID: $BACKEND_PID (http://localhost:8000)"

# 프론트엔드 의존성 설치 & 실행
echo ""
echo "[2/2] 프론트엔드 시작 중..."
cd ../frontend
npm install --silent
npm run dev &
FRONTEND_PID=$!
echo "  프론트엔드 PID: $FRONTEND_PID (http://localhost:3000)"

echo ""
echo "========================================="
echo "  앱 실행 중: http://localhost:3000"
echo "  종료: Ctrl+C"
echo "========================================="

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT TERM
wait
