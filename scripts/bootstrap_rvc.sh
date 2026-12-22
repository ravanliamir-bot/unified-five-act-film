#!/usr/bin/env bash
set -euo pipefail

# Bootstrap RVC runtime + pretrained base weights + HMK_v3 voice model
# from the public GitHub Release asset on ravanliamir-bot/hmk-reels-engine.
# Zero Google Drive OAuth required; zero Fish Audio dependencies.

MODEL_NAME="${HMK_MODEL_NAME:-HMK_v3}"
MODEL_ZIP_URL="${HMK_MODEL_ZIP_URL:-https://github.com/ravanliamir-bot/hmk-reels-engine/releases/download/voice-models/HMK_v3_model.zip}"
RVC_REPO="${HMK_RVC_REPO:-./rvc_repo}"
RVC_VENV="${HMK_RVC_VENV:-./rvc_infer_env}"
MODEL_DIR="${HMK_MODEL_DIR:-./downloads/rvc_model_v3}"

echo "[1/4] Checking RVC repository..."
if [ ! -d "${RVC_REPO}/infer" ]; then
  git clone --depth 1 https://github.com/RVC-Project/Retrieval-based-Voice-Conversion-WebUI.git "${RVC_REPO}"
fi

echo "[2/4] Checking Python RVC inference environment..."
if [ ! -x "${RVC_VENV}/bin/python" ]; then
  PY_BIN="$(command -v python3.11 || command -v python3.10 || command -v python3)"
  if [ "${PY_BIN}" = "$(command -v python3)" ] && "${PY_BIN}" -c "import sys; exit(0 if sys.version_info < (3,13) else 1)" 2>/dev/null; then
    echo "Using ${PY_BIN}"
  elif command -v python3.11 >/dev/null 2>&1; then
    PY_BIN="$(command -v python3.11)"
  else
    sudo apt-get install -y -qq software-properties-common
    sudo add-apt-repository -y ppa:deadsnakes/ppa
    sudo apt-get update -qq
    sudo apt-get install -y -qq python3.11 python3.11-venv python3.11-dev
    PY_BIN="$(command -v python3.11)"
  fi
  "${PY_BIN}" -m venv "${RVC_VENV}"
  "${RVC_VENV}/bin/pip" install --upgrade pip wheel
  "${RVC_VENV}/bin/pip" install --no-cache-dir \
    torch==2.4.1+cpu torchaudio==2.4.1+cpu --index-url https://download.pytorch.org/whl/cpu
  "${RVC_VENV}/bin/pip" install --no-cache-dir \
    "numpy<2" "faiss-cpu>=1.8.0" "librosa>=0.10.2,<0.11" "einops>=0.8.0" \
    "ffmpeg-python>=0.2.0" "av>=13.0.0" "scipy" "soundfile" \
    "transformers>=4.40.0,<4.50.0" "safetensors" "praat-parselmouth" "pyworld" "torchcrepe"
fi

echo "[3/4] Checking RVC base weights (hubert_base & rmvpe.pt)..."
mkdir -p "${RVC_REPO}/assets/rmvpe" "${RVC_REPO}/assets/hubert_base"
if [ ! -f "${RVC_REPO}/assets/rmvpe/rmvpe.pt" ]; then
  curl -fsSL "https://huggingface.co/lj1995/VoiceConversionWebUI/resolve/main/rmvpe.pt" \
    -o "${RVC_REPO}/assets/rmvpe/rmvpe.pt"
fi
if [ ! -f "${RVC_REPO}/assets/hubert_base/.source_lj1995_contentvec" ] || [ ! -f "${RVC_REPO}/assets/hubert_base/pytorch_model.bin" ]; then
  curl -fsSL -L "https://huggingface.co/lj1995/VoiceConversionWebUI/resolve/main/hubert_base/config.json" \
    -o "${RVC_REPO}/assets/hubert_base/config.json"
  curl -fsSL -L "https://huggingface.co/lj1995/VoiceConversionWebUI/resolve/main/hubert_base/pytorch_model.bin" \
    -o "${RVC_REPO}/assets/hubert_base/pytorch_model.bin"
  curl -fsSL -L "https://huggingface.co/lj1995/VoiceConversionWebUI/resolve/main/hubert_base/preprocessor_config.json" \
    -o "${RVC_REPO}/assets/hubert_base/preprocessor_config.json"
  touch "${RVC_REPO}/assets/hubert_base/.source_lj1995_contentvec"
fi

echo "[4/4] Checking ${MODEL_NAME} voice model..."
mkdir -p "${MODEL_DIR}"
if [ ! -f "${MODEL_DIR}/${MODEL_NAME}.pth" ]; then
  TMP_ZIP="${MODEL_DIR}/${MODEL_NAME}_model.zip"
  echo "Downloading ${MODEL_NAME} from ${MODEL_ZIP_URL} ..."
  curl -fsSL -L "${MODEL_ZIP_URL}" -o "${TMP_ZIP}"
  unzip -o -q "${TMP_ZIP}" -d "${MODEL_DIR}"
  rm -f "${TMP_ZIP}"
fi

ls -lh "${MODEL_DIR}"
echo "RVC bootstrap complete."
