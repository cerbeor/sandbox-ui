// Karma configuration. `npm test` runs headed and watches; `npm run test:ci`
// runs once in ChromeHeadless with coverage thresholds enforced.
// Same settings as EHR-Sandbox/ui, with the library's stricter gate.
module.exports = function (config) {
  config.set({
    basePath: '',
    frameworks: ['jasmine'],
    plugins: [
      require('karma-jasmine'),
      require('karma-chrome-launcher'),
      require('karma-jasmine-html-reporter'),
      require('karma-coverage'),
      require('karma-junit-reporter'),
    ],
    client: {
      jasmine: {
        // Surface order-dependent tests early rather than in CI.
        random: true,
        failSpecWithNoExpectations: true,
      },
      clearContext: false,
    },
    jasmineHtmlReporter: {suppressAll: true},
    coverageReporter: {
      dir: require('path').join(__dirname, '../../coverage/sandbox-ui'),
      subdir: '.',
      reporters: [{type: 'html'}, {type: 'text-summary'}, {type: 'lcovonly'}],
      // Ratchet: a floor that is only ever raised. Every block moved into the
      // library arrives with its specs.
      check: {
        global: {
          statements: 80,
          branches: 70,
          functions: 70,
          lines: 80,
        },
      },
    },
    junitReporter: {
      outputDir: require('path').join(__dirname, '../../coverage/sandbox-ui'),
      outputFile: 'junit.xml',
      useBrowserName: false,
    },
    reporters: ['progress', 'kjhtml'],
    browsers: ['Chrome'],
    customLaunchers: {
      ChromeHeadlessCI: {
        base: 'ChromeHeadless',
        flags: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
      },
    },
    restartOnFileChange: true,
  });
};
