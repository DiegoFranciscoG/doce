/** The web can live at the root of a domain or inside a folder, like the pages of a GitHub project. */
module.exports = ({ config }) => ({ ...config, experiments: { baseUrl: process.env.WEB_BASE ?? '' } })
