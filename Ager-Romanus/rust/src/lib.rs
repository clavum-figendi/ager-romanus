//! The engines of Ager Romanus. Each file named here is built by itself into a
//! WebAssembly module (`npm run build:rust`). Together they make this crate, so
//! that one `cargo test` runs the tests of all of them. The civic clock
//! (civic.rs) and the map raster (relief.rs) have hosts only in the browser.
pub mod checkpoint;
pub mod client;
pub mod combat;
pub mod economy;
pub mod households;
pub mod labor;
pub mod landscape;
pub mod panel;
pub mod region;
pub mod routing;
pub mod street;
