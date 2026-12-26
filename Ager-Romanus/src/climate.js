// What a country's weather is used to. A dry coast reaps less from the same ground than the Po plain, in every year; a
// bad harvest is one that falls short of what that country usually gives.
const BIAS = Object.freeze({ dry: -38, wet: 12 });
export const climateBias = w => BIAS[w.options.climate] ?? 0;
/** The crop that farmers expect this year, in the hundred of what this country usually gives. */
export const cropOutlook = w => Math.round(w.harvestForecast * 100 / (100 + climateBias(w)));
