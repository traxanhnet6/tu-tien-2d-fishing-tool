cmake_minimum_required(VERSION 3.22)
project(vieneu_jni)

add_library(sea_g2p_rs SHARED IMPORTED)
set_target_properties(sea_g2p_rs PROPERTIES
    IMPORTED_LOCATION ${CMAKE_CURRENT_SOURCE_DIR}/src/main/jniLibs/${ANDROID_ABI}/libsea_g2p_rs.so)

add_library(vieneu_jni SHARED src/main/cpp/sea_g2p_jni.c)
target_include_directories(vieneu_jni PRIVATE src/main/cpp)
target_link_libraries(vieneu_jni sea_g2p_rs)
