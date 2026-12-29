const appJson = require('./app.json');

module.exports = {
  expo: {
    ...appJson.expo,
    extra: {
      ...appJson.expo.extra,
      eas: {
        ...appJson.expo.extra?.eas,
        projectId:
          process.env.EAS_PROJECT_ID ||
          appJson.expo.extra?.eas?.projectId ||
          '24d65334-bb0b-4d19-a3c5-c74f6a2b8c04',
      },
    },
    plugins: [
      ...(appJson.expo.plugins || []),
    ]
  },
};