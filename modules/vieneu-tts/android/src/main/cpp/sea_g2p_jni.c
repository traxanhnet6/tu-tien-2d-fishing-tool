/* Cầu JNI cho sea-g2p (Rust, C ABI) — dùng trong module vieneu-tts Android.
 * Chuỗi qua JNI dùng modified UTF-8; văn bản tiếng Việt + phoneme IPA đều
 * thuộc BMP (không có NUL, không có ký tự ngoài BMP) nên trùng UTF-8 chuẩn. */
#include <jni.h>
#include <stdlib.h>
#include <string.h>
#include "sea_g2p.h"

static jstring to_jstring(JNIEnv *env, char *s) {
    if (!s) return NULL;
    jstring out = (*env)->NewStringUTF(env, s);
    sea_g2p_string_free(s);
    return out;
}

JNIEXPORT jlong JNICALL
Java_expo_modules_vieneutts_SeaG2p_nativeOpen(JNIEnv *env, jobject thiz, jstring dictPath) {
    const char *path = (*env)->GetStringUTFChars(env, dictPath, NULL);
    if (!path) return 0;
    sea_g2p *g = sea_g2p_open(path);
    (*env)->ReleaseStringUTFChars(env, dictPath, path);
    return (jlong)(intptr_t)g;
}

JNIEXPORT void JNICALL
Java_expo_modules_vieneutts_SeaG2p_nativeClose(JNIEnv *env, jobject thiz, jlong handle) {
    sea_g2p_close((sea_g2p *)(intptr_t)handle);
}

JNIEXPORT jstring JNICALL
Java_expo_modules_vieneutts_SeaG2p_nativePhonemize(JNIEnv *env, jobject thiz, jlong handle, jstring text, jboolean puncNorm) {
    const char *t = (*env)->GetStringUTFChars(env, text, NULL);
    if (!t) return NULL;
    char *out = sea_g2p_phonemize((const sea_g2p *)(intptr_t)handle, t, puncNorm ? 1 : 0);
    (*env)->ReleaseStringUTFChars(env, text, t);
    return to_jstring(env, out);
}

JNIEXPORT jstring JNICALL
Java_expo_modules_vieneutts_SeaG2p_nativeNormalize(JNIEnv *env, jobject thiz, jlong handle, jstring text, jboolean puncNorm) {
    const char *t = (*env)->GetStringUTFChars(env, text, NULL);
    if (!t) return NULL;
    char *out = sea_g2p_normalize((const sea_g2p *)(intptr_t)handle, t, puncNorm ? 1 : 0);
    (*env)->ReleaseStringUTFChars(env, text, t);
    return to_jstring(env, out);
}

JNIEXPORT jstring JNICALL
Java_expo_modules_vieneutts_SeaG2p_nativePuncNorm(JNIEnv *env, jobject thiz, jstring text) {
    const char *t = (*env)->GetStringUTFChars(env, text, NULL);
    if (!t) return NULL;
    char *out = sea_g2p_punc_norm(t);
    (*env)->ReleaseStringUTFChars(env, text, t);
    return to_jstring(env, out);
}

JNIEXPORT jstring JNICALL
Java_expo_modules_vieneutts_SeaG2p_nativeLastError(JNIEnv *env, jobject thiz) {
    const char *e = sea_g2p_last_error();
    if (!e) return NULL;
    return (*env)->NewStringUTF(env, e);
}
