#include <jni.h>
#include <math.h>
// Area of two rectangular gable slopes, with actual sloping length.
JNIEXPORT jdouble JNICALL Java_ru_djalka_design_MainActivity_roofArea(JNIEnv* env,jclass clazz,jdouble w,jdouble d,jdouble rise){
 return w*hypot(d,2*rise);
}
