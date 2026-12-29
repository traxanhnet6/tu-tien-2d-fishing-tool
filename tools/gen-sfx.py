#!/usr/bin/env python3
"""Sinh hieu ung am thanh offline cho Kinh Dich (2.5.9).

Toan bo am thanh duoc tong hop bang cong thuc trong tep nay (song sine
phan am kim loai + nhieu loc giay), hat giong co dinh, khong dung mau
am thanh ben ngoai nen khong dinh ban quyen. Chay lai cho ra dung cac
tep WAV trong assets/sfx/.

Moc thoi gian khop animation SanKhauQueBai:
- xu-gieo.wav (2,05s): xoc xu 0-0,42s, hat ra, cham khan ~1,08-1,25s,
  nay nho 1,38-1,56s, lac nghieng on dinh 1,68-1,90s.
- xao-bai.wav (3,05s): riffle lan 1 (0-1,05s), nghi ngan, riffle lan 2
  (1,17-2,22s), cat bai truot 2,25-2,75s, dat bo bai 2,92s.
- lat-bai.wav (1,25s): truot la 0-0,34s, nhac + lat mat 0,34-0,75s,
  cham khan ~1,02s.
"""
import math
import os
import random
import struct
import wave

SR = 22050
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "sfx")


def ghi_wav(ten, mau):
    os.makedirs(OUT, exist_ok=True)
    dinh = max(abs(x) for x in mau) or 1.0
    he_so = 0.82 / dinh
    duong = os.path.join(OUT, ten)
    with wave.open(duong, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        khung = b"".join(
            struct.pack("<h", max(-32767, min(32767, int(x * he_so * 32767))))
            for x in mau
        )
        w.writeframes(khung)
    rms = math.sqrt(sum((x * he_so) ** 2 for x in mau) / len(mau))
    print(f"{ten}: {len(mau)/SR:.2f}s peak={0.82:.2f} rms={rms:.3f} "
          f"{os.path.getsize(duong)} byte")


def them(mau, luc, doan, am_luong=1.0):
    bat_dau = int(luc * SR)
    for i, x in enumerate(doan):
        j = bat_dau + i
        if 0 <= j < len(mau):
            mau[j] += x * am_luong


def tieng_xu(rng, tan_so, do_dai, do_vang):
    """Mot tieng leng keng: phan am khong dieu hoa cua dong xu kim loai."""
    n = int(do_dai * SR)
    phan_am = [(1.0, 1.0), (2.76, 0.55), (5.40, 0.30), (8.93, 0.16), (13.3, 0.07)]
    pha = [rng.random() * math.tau for _ in phan_am]
    ra = []
    for i in range(n):
        t = i / SR
        bao = math.exp(-t / do_vang) * min(1.0, t / 0.0015)
        x = sum(bien * math.sin(math.tau * tan_so * he * t + pha[k])
                for k, (he, bien) in enumerate(phan_am))
        # Tieng cham canh sac o dau tieng.
        if t < 0.006:
            x += (rng.random() * 2 - 1) * 0.7 * (1 - t / 0.006)
        ra.append(x * bao)
    return ra


def nhieu_giay(rng, do_dai, cat_thap=0.22, cat_cao=0.75):
    """Nhieu loc bang thong mo phong tieng giay soat."""
    n = int(do_dai * SR)
    ra = []
    thap = 0.0
    truoc = 0.0
    for _ in range(n):
        trang = rng.random() * 2 - 1
        thap += cat_thap * (trang - thap)          # loc thap: bo tieng xit gat
        cao = thap - truoc                          # loc cao nhe: giu do soat
        truoc = thap
        ra.append(thap * (1 - cat_cao) + cao * cat_cao * 2.2)
    return ra


def bao_hinh(doan, len_giay=0.02, xuong_giay=0.08):
    n = len(doan)
    len_n = max(1, int(len_giay * SR))
    xuong_n = max(1, int(xuong_giay * SR))
    ra = []
    for i, x in enumerate(doan):
        he = min(1.0, i / len_n, (n - i) / xuong_n)
        ra.append(x * max(0.0, he))
    return ra


def tieng_thump(rng, do_dai=0.16, tan_so=95):
    n = int(do_dai * SR)
    ra = []
    thap = 0.0
    for i in range(n):
        t = i / SR
        trang = rng.random() * 2 - 1
        thap += 0.08 * (trang - thap)
        ra.append((math.sin(math.tau * tan_so * t) * 0.8 + thap * 1.6)
                  * math.exp(-t / 0.045) * min(1.0, t / 0.004))
    return ra


def sinh_xu():
    rng = random.Random(20261229)
    mau = [0.0] * int(2.05 * SR)
    # Xoc ba dong xu trong tay: va nhau lanh cach, nhanh va nhe.
    luc = 0.02
    while luc < 0.40:
        them(mau, luc, tieng_xu(rng, rng.uniform(2400, 3400), 0.09, 0.018),
             rng.uniform(0.25, 0.5))
        luc += rng.uniform(0.035, 0.075)
    # Hat ra: tieng gio nhe.
    them(mau, 0.42, bao_hinh(nhieu_giay(rng, 0.35, 0.10, 0.5), 0.08, 0.2), 0.35)
    # Ba dong cham khan lech nhau 0,07-0,09s nhu animation.
    for luc, vol in [(1.08, 1.0), (1.16, 0.9), (1.25, 0.85)]:
        them(mau, luc, tieng_xu(rng, rng.uniform(1850, 2350), 0.55, 0.11), vol)
    # Nay nho tren khan.
    for luc, vol in [(1.38, 0.55), (1.47, 0.48), (1.56, 0.4)]:
        them(mau, luc, tieng_xu(rng, rng.uniform(2100, 2700), 0.35, 0.07), vol)
    # Lac nghieng on dinh roi yen.
    for luc, vol in [(1.68, 0.3), (1.79, 0.2)]:
        them(mau, luc, tieng_xu(rng, rng.uniform(2300, 2900), 0.3, 0.06), vol)
    ghi_wav("xu-gieo.wav", mau)


def dot_xao(rng, mau, bat_dau, ket_thuc, vol):
    """Mot dot riffle: tung la tuoc xuong soat soat nhanh dan roi cham lai."""
    luc = bat_dau + 0.06
    while luc < ket_thuc - 0.08:
        tien = (luc - bat_dau) / (ket_thuc - bat_dau)
        do_dai = rng.uniform(0.05, 0.11)
        them(mau, luc, bao_hinh(nhieu_giay(rng, do_dai), 0.008, 0.045),
             vol * rng.uniform(0.55, 1.0) * (0.65 + 0.5 * math.sin(math.pi * tien)))
        luc += rng.uniform(0.028, 0.06)


def sinh_xao_bai():
    rng = random.Random(20261230)
    mau = [0.0] * int(3.05 * SR)
    dot_xao(rng, mau, 0.0, 1.05, 0.9)      # riffle lan 1
    dot_xao(rng, mau, 1.17, 2.22, 1.0)     # riffle lan 2
    # Cat bai: nua bo truot tren khan roi dat xuong.
    them(mau, 2.25, bao_hinh(nhieu_giay(rng, 0.5, 0.16, 0.6), 0.06, 0.16), 0.55)
    them(mau, 2.92, tieng_thump(rng), 0.8)
    them(mau, 2.92, bao_hinh(nhieu_giay(rng, 0.1), 0.005, 0.06), 0.5)
    ghi_wav("xao-bai.wav", mau)


def sinh_lat_bai():
    rng = random.Random(20261231)
    mau = [0.0] * int(1.25 * SR)
    # Truot la ra khoi bo.
    them(mau, 0.0, bao_hinh(nhieu_giay(rng, 0.36, 0.18, 0.65), 0.03, 0.12), 0.6)
    # Nhac len + lat mat: tieng giay phap phoi.
    them(mau, 0.34, bao_hinh(nhieu_giay(rng, 0.42, 0.13, 0.7), 0.1, 0.18), 0.85)
    them(mau, 0.66, bao_hinh(nhieu_giay(rng, 0.09), 0.006, 0.05), 0.9)
    # Cham khan, vo nhe roi yen.
    them(mau, 1.02, tieng_thump(rng, 0.14, 120), 0.65)
    them(mau, 1.02, bao_hinh(nhieu_giay(rng, 0.12), 0.005, 0.07), 0.55)
    ghi_wav("lat-bai.wav", mau)


if __name__ == "__main__":
    sinh_xu()
    sinh_xao_bai()
    sinh_lat_bai()
