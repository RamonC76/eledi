import java.util.Properties
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// La firma se lee de android/keystore.properties, que nunca se sube al repositorio.
val firma = Properties().apply {
    rootProject.file("keystore.properties").takeIf { it.exists() }?.inputStream()?.use { load(it) }
}

// La app web de la raíz del repositorio es la única fuente: se copia a los assets al compilar.
abstract class CopiarWeb @Inject constructor(private val fs: FileSystemOperations) : DefaultTask() {
    @get:InputFiles @get:PathSensitive(PathSensitivity.RELATIVE) abstract val origen: ConfigurableFileCollection
    @get:OutputDirectory abstract val destino: DirectoryProperty
    @TaskAction fun copiar() { fs.sync { from(origen.asFileTree); into(destino) } }
}
val copiarWeb = tasks.register<CopiarWeb>("copiarWeb") {
    origen.from(fileTree(rootProject.file("..")) {
        include("index.html", "*.css", "*.js", "ia/**", "fuentes/**", "marca/**")
    })
}

android {
    namespace = "mx.cormendata.eledi"
    compileSdk = 36
    defaultConfig {
        applicationId = "mx.cormendata.eledi"
        minSdk = 29
        targetSdk = 36
        versionCode = 6
        versionName = "1.5.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }
    signingConfigs {
        if (firma.isNotEmpty()) create("propia") {
            storeFile = rootProject.file(firma.getProperty("storeFile"))
            storePassword = firma.getProperty("storePassword")
            keyAlias = firma.getProperty("keyAlias")
            keyPassword = firma.getProperty("keyPassword")
        }
    }
    buildTypes {
        release {
            ndk { abiFilters += listOf("arm64-v8a", "armeabi-v7a") }
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.findByName("propia")
        }
        debug {
            applicationIdSuffix = ".debug"
            ndk { abiFilters += listOf("arm64-v8a", "x86_64") }
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    androidResources { noCompress += "onnx" }
    buildFeatures { buildConfig = true }
}
kotlin { compilerOptions { jvmTarget.set(JvmTarget.JVM_17) } }
androidComponents {
    onVariants { it.sources.assets?.addGeneratedSourceDirectory(copiarWeb, CopiarWeb::destino) }
}

dependencies {
    implementation("androidx.core:core-ktx:1.17.0")
    implementation("androidx.activity:activity-ktx:1.11.0")
    implementation("androidx.webkit:webkit:1.14.0")
    implementation("com.microsoft.onnxruntime:onnxruntime-android:1.23.0")
    androidTestImplementation("androidx.test.ext:junit:1.3.0")
    androidTestImplementation("androidx.test:runner:1.7.0")
}
