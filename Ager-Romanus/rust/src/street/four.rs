//! Four numbers worked on at once: one vector register in the browser, plain
//! numbers in native tests and for browsers without such registers.
use std::ops::{Add, Div, Mul, Sub};

#[cfg(target_feature = "simd128")]
use core::arch::wasm32::*;

#[cfg(target_feature = "simd128")]
#[derive(Clone, Copy)]
pub struct Four(v128);
#[cfg(not(target_feature = "simd128"))]
#[derive(Clone, Copy)]
pub struct Four([f32; 4]);

#[cfg(target_feature = "simd128")]
impl Four {
    pub fn new([a, b, c, d]: [f32; 4]) -> Self {
        Four(f32x4(a, b, c, d))
    }
    pub fn all(v: f32) -> Self {
        Four(f32x4_splat(v))
    }
    pub fn lanes(self) -> [f32; 4] {
        [f32x4_extract_lane::<0>(self.0), f32x4_extract_lane::<1>(self.0), f32x4_extract_lane::<2>(self.0), f32x4_extract_lane::<3>(self.0)]
    }
    pub fn min(self, o: Self) -> Self {
        Four(f32x4_pmin(self.0, o.0))
    }
    pub fn max(self, o: Self) -> Self {
        Four(f32x4_pmax(self.0, o.0))
    }
    pub fn abs(self) -> Self {
        Four(f32x4_abs(self.0))
    }
    pub fn sqrt(self) -> Self {
        Four(f32x4_sqrt(self.0))
    }
    pub fn floor(self) -> Self {
        Four(f32x4_floor(self.0))
    }
    /// `a` where this is below `than`, `b` elsewhere.
    pub fn below(self, than: Self, a: Self, b: Self) -> Self {
        Four(v128_bitselect(a.0, b.0, f32x4_lt(self.0, than.0)))
    }
}
#[cfg(target_feature = "simd128")]
macro_rules! lanes {
    ($($op:ident $name:ident $by:ident;)*) => { $(impl $op for Four { type Output = Self; fn $name(self, o: Self) -> Self { Four($by(self.0, o.0)) } })* };
}
#[cfg(target_feature = "simd128")]
lanes! { Add add f32x4_add; Sub sub f32x4_sub; Mul mul f32x4_mul; Div div f32x4_div; }

#[cfg(not(target_feature = "simd128"))]
impl Four {
    fn zip(self, o: Self, f: impl Fn(f32, f32) -> f32) -> Self {
        Four(std::array::from_fn(|i| f(self.0[i], o.0[i])))
    }
    pub fn new(v: [f32; 4]) -> Self {
        Four(v)
    }
    pub fn all(v: f32) -> Self {
        Four([v; 4])
    }
    pub fn lanes(self) -> [f32; 4] {
        self.0
    }
    pub fn min(self, o: Self) -> Self {
        self.zip(o, f32::min)
    }
    pub fn max(self, o: Self) -> Self {
        self.zip(o, f32::max)
    }
    pub fn abs(self) -> Self {
        Four(self.0.map(f32::abs))
    }
    pub fn sqrt(self) -> Self {
        Four(self.0.map(f32::sqrt))
    }
    pub fn floor(self) -> Self {
        Four(self.0.map(f32::floor))
    }
    /// `a` where this is below `than`, `b` elsewhere.
    pub fn below(self, than: Self, a: Self, b: Self) -> Self {
        Four(std::array::from_fn(|i| if self.0[i] < than.0[i] { a.0[i] } else { b.0[i] }))
    }
}
#[cfg(not(target_feature = "simd128"))]
macro_rules! lanes {
    ($($op:ident $name:ident $by:tt;)*) => { $(impl $op for Four { type Output = Self; fn $name(self, o: Self) -> Self { self.zip(o, |a, b| a $by b) } })* };
}
#[cfg(not(target_feature = "simd128"))]
lanes! { Add add +; Sub sub -; Mul mul *; Div div /; }

impl Add<f32> for Four {
    type Output = Self;
    fn add(self, v: f32) -> Self {
        self + Four::all(v)
    }
}
impl Mul<f32> for Four {
    type Output = Self;
    fn mul(self, v: f32) -> Self {
        self * Four::all(v)
    }
}
