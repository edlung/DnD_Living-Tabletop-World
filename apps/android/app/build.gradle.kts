import java.util.Properties

plugins {
    alias(libs.plugins.android.application)
}

/** The page's shim both shells inject (docs/adr/0070-native-apps.md §2, §8), as an asset. */
abstract class CopyShim : DefaultTask() {
    @get:InputFile
    abstract val shim: RegularFileProperty

    @get:OutputDirectory
    abstract val outputDir: DirectoryProperty

    @TaskAction
    fun copy() {
        val out = outputDir.get().asFile
        out.mkdirs()
        shim.get().asFile.copyTo(out.resolve("ltw-native.js"), overwrite = true)
    }
}

val copyShim = tasks.register<CopyShim>("copyShim") {
    shim.set(layout.projectDirectory.file("../../native-shim/ltw-native.js"))
}

/**
 * The table client (offline Stage 1280), built by `pnpm run table:build`, as the app's `table/`
 * assets; `TableAssets` serves them. Without a build the app fails here, not on the phone.
 */
abstract class CopyTable : DefaultTask() {
    @get:InputDirectory
    abstract val dist: DirectoryProperty

    @get:OutputDirectory
    abstract val outputDir: DirectoryProperty

    @TaskAction
    fun copy() {
        val source = dist.get().asFile
        if (!source.resolve("index.html").isFile) {
            throw GradleException("The table client is not built: run pnpm run table:build in the repository first.")
        }
        val out = outputDir.get().asFile.resolve("table")
        out.deleteRecursively()
        source.copyRecursively(out, overwrite = true)
        out.resolve("sw.js").delete()
        // A library build ships every book (offline Stage 1330); a player's phone carries only the
        // starter books: heroes open from their codes, the DM's tablet holds the library.
        val packs = out.resolve("packs")
        val precache = packs.resolve("precache.json")
        if (precache.isFile) {
            @Suppress("UNCHECKED_CAST")
            val keep = (groovy.json.JsonSlurper().parse(precache) as List<String>).toSet()
            packs.listFiles()?.filter { it.isDirectory && it.name !in keep }?.forEach { it.deleteRecursively() }
            val index = packs.resolve("index.json")
            @Suppress("UNCHECKED_CAST")
            val books = (groovy.json.JsonSlurper().parse(index) as List<Map<String, Any?>>).filter { it["id"] in keep }
            index.writeText(groovy.json.JsonOutput.toJson(books))
        }
    }
}

val copyTable = tasks.register<CopyTable>("copyTable") {
    dist.set(layout.projectDirectory.dir("../../table/dist"))
}

// A release key stays outside the repository: keystore.properties (ignored) names it.
val keystore = rootProject.file("keystore.properties")

android {
    namespace = "tech.vardahei.ltw.player"
    compileSdk = 37

    defaultConfig {
        applicationId = "tech.vardahei.ltw.player"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"
    }

    signingConfigs {
        if (keystore.exists()) {
            create("release") {
                val properties = Properties().apply { keystore.inputStream().use { load(it) } }
                storeFile = file(properties.getProperty("storeFile"))
                storePassword = properties.getProperty("storePassword")
                keyAlias = properties.getProperty("keyAlias")
                keyPassword = properties.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.findByName("release")
        }
    }

    buildFeatures {
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    testOptions {
        unitTests.all {
            val cases = file("../../native-shim/cases.json")
            it.inputs.file(cases)
            it.systemProperty("ltw.cases", cases.absolutePath)
        }
    }

    lint {
        abortOnError = true
        checkReleaseBuilds = true
    }
}

androidComponents {
    onVariants { variant ->
        variant.sources.assets?.addGeneratedSourceDirectory(copyShim, CopyShim::outputDir)
        variant.sources.assets?.addGeneratedSourceDirectory(copyTable, CopyTable::outputDir)
    }
}

dependencies {
    implementation(libs.androidx.activity)
    implementation(libs.androidx.browser)
    implementation(libs.androidx.camera.camera2)
    implementation(libs.androidx.camera.lifecycle)
    implementation(libs.androidx.camera.view)
    implementation(libs.androidx.core)
    implementation(libs.androidx.splashscreen)
    implementation(libs.androidx.webkit)
    implementation(libs.zxing.core)
    testImplementation(libs.junit)
    testImplementation(libs.json)
}
