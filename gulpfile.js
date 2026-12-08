const gulp = require('gulp');
const sass = require('gulp-sass')(require('sass'));
const rename = require('gulp-rename');
const zip = require('gulp-zip');

const { rollup } = require('rollup');
const terser = require('@rollup/plugin-terser');

const fs = require('fs');

const package = require('./package.json');
const moduleName = package.name;

const bundleTask = () => {
	return rollup({
		input: './src/index.js',
		plugins: [
			terser()
		]
	}).then(bundle => {
		return bundle.write({
			file: `./devbuild/${moduleName}.js`,
			format: 'iife',
			sourcemap: true
		});
	});
};

const moduleTask = (cb) => {
	const module = {
		"id": moduleName,
		"title": package.title,
		"description": package.description,
		"version": package.version,
		"authors": package.authors,
		"url": package.url,
		"manifest": package.manifest,
		"download": package.download,
		"readme": package.readme,
		"changelog": package.changelog,
		"bugs": package.bugs,
		"compatibility": package.compatibility,
		"scripts": [
			`${moduleName}.js`
		],
		"styles": []
	};

	if ('MANIFEST' in process.env) {
		module.manifest = process.env.MANIFEST;
	}

	if ('DOWNLOAD' in process.env) {
		module.download = process.env.DOWNLOAD;
	}

	const stylePath = `${moduleName}.css`;
	if (fs.existsSync(`devbuild/${stylePath}`)) {
		module.styles.push(stylePath);
	}

	fs.writeFile('devbuild/module.json', JSON.stringify(module, null, '  '), cb);
};

const stylesTask = (cb) => {
	const mainPath = './styles/main.scss';
	if (fs.existsSync(mainPath)) {
		return gulp.src(mainPath)
			.pipe(sass().on('error', sass.logError))
			.pipe(rename(`${moduleName}.css`))
			.pipe(gulp.dest('./devbuild'));
	}
	cb();
};

const assetsTask = () => {
	return gulp.src('./assets/**/*')
		.pipe(gulp.dest('./devbuild/assets'));
};

// Set FOUNDRY_MODULES to your Foundry "Data/modules" folder to use `npm run build`.
const outputToFoundryTask = () => {
	const modulesPath = process.env.FOUNDRY_MODULES || "C:\\FoundryVTT\\Data\\modules";
	return gulp.src("./devbuild/**/*")
		.pipe(gulp.dest(`${modulesPath}/${moduleName}`));
};

const devToDist = () => {
	return gulp.src("./devbuild/**/*")
		.pipe(gulp.dest("./dist"));
};

const zipBuild = () => {
	return gulp.src('./dist/**')
		.pipe(zip('tokenstamp2-foundry-module-latest.zip'))
		.pipe(gulp.dest('./releases'));
};

const cleanTask = (cb) => {
	fs.rmSync('./devbuild', { recursive: true, force: true });
	fs.rmSync('./dist', { recursive: true, force: true });
	cb();
};

const buildSteps = [cleanTask, bundleTask, stylesTask, assetsTask, moduleTask];

gulp.task('bundle', bundleTask);
gulp.task('module', moduleTask);
gulp.task('styles', stylesTask);
gulp.task('assets', assetsTask);
gulp.task('toFoundry', outputToFoundryTask);

gulp.task('build', gulp.series(...buildSteps, outputToFoundryTask));
gulp.task('release', gulp.series(...buildSteps, devToDist, zipBuild));

gulp.task('watch', () => {
	gulp.watch('src/**/*.js', bundleTask);
	gulp.watch('styles/**/*.scss', stylesTask);
});
