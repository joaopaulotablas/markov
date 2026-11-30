"""Converte as estátuas (PNG com transparência) nas grades de brilho do slide final em ASCII.

Uso (na pasta apresentacao/ascii):  python gerar_ascii.py   ->  ascii_deuses.json
O Zeus vem de uma foto (busto de Otricoli) recortada com GrabCut do OpenCV.
"""
import json, pathlib
import cv2
import numpy as np

AQUI = pathlib.Path(__file__).resolve().parent
NIVEIS = "0123456789abcdefghijklmnopqrstuvwxyz"   # 36 níveis de brilho; espaço = transparente


def grade(caminho, linhas, proporcao, aspecto_char=0.6, margem=0.04):
    im = cv2.imread(str(caminho), cv2.IMREAD_UNCHANGED)
    if im.shape[2] == 3:
        im = np.dstack([im, np.full(im.shape[:2], 255, np.uint8)])
    ys, xs = np.where(im[:, :, 3] > 40)
    im = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    h, w = im.shape[:2]
    tw, th = (w, int(w / proporcao)) if w / h > proporcao else (int(h * proporcao), h)
    tw, th = int(tw * (1 + margem)), int(th * (1 + margem))
    tela = np.zeros((th, tw, 4), np.uint8)
    tela[th - h:, (tw - w) // 2:(tw - w) // 2 + w] = im          # apoiado na base
    cols = int(round(linhas * proporcao / aspecto_char))
    peq = cv2.resize(tela, (cols * 4, linhas * 4), interpolation=cv2.INTER_AREA)
    lum = cv2.cvtColor(peq[:, :, :3], cv2.COLOR_BGR2GRAY)
    cl = cv2.createCLAHE(clipLimit=2.2, tileGridSize=(6, 6)).apply(lum).astype(np.float32) / 255
    borda = cv2.Laplacian(cv2.GaussianBlur(cl, (0, 0), 1.2), cv2.CV_32F)
    v = np.clip(cl * 0.85 + np.abs(borda) * 0.9, 0, 1)
    alfa = peq[:, :, 3].astype(np.float32) / 255
    v = cv2.resize(v, (cols, linhas), interpolation=cv2.INTER_AREA)
    alfa = cv2.resize(alfa, (cols, linhas), interpolation=cv2.INTER_AREA)
    rows = ["".join(" " if alfa[y, x] < 0.35 else NIVEIS[int(min(v[y, x], 0.999) * 36)] for x in range(cols)) for y in range(linhas)]
    return {"c": cols, "r": linhas, "rows": rows}


if __name__ == "__main__":
    F = AQUI / "fontes"
    out = {k: grade(F / f"{k}.png", 44, 0.8) for k in ["zeus", "atena", "apolo", "poseidon"]}
    out["hermes"] = grade(F / "hermes.png", 30, 0.72)
    json.dump(out, open(AQUI / "ascii_deuses.json", "w"), ensure_ascii=False)
    print("ascii_deuses.json gerado")
