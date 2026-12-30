/**
 * The pictures the plants are dressed in, in the order they lie on the sheet (`public/assets/textures/leaves/branches.webp`), written by
 * tools/trees/leaves.py: do not change by hand. Each grows from the middle of its bottom edge. `height`: how high it is in life (m). `left` and `right`:
 * how far from its middle there is leaf, as a share of its width, at nine heights from the foot up. `thin`: how much its cut is raised with every halving
 * of its size, so that far away as much of it is leaf as near by.
 */
export type Picture = { height: number; thin: number; left: readonly number[]; right: readonly number[] };
/** One picture's size on the sheet (pixels), and how many lie side by side. */
export const PICTURE = { width: 512, height: 1024, across: 4 } as const;
export const PICTURES = {
  fir: { height: 2.3, thin: -0.028, left: [0.162, 0.408, 0.459, 0.498, 0.498, 0.457, 0.385, 0.359, 0.168], right: [0.055, 0.354, 0.373, 0.375, 0.457, 0.457, 0.457, 0.307, 0.207] },
  fir2: { height: 2.3, thin: -0.034, left: [0.193, 0.408, 0.451, 0.451, 0.455, 0.455, 0.404, 0.385, 0.232], right: [0.264, 0.410, 0.410, 0.473, 0.480, 0.480, 0.443, 0.240, 0.209] },
  hemlock: { height: 1.9, thin: -0.037, left: [0.049, 0.377, 0.438, 0.480, 0.480, 0.455, 0.328, 0.248, 0.164], right: [0.227, 0.410, 0.477, 0.498, 0.498, 0.484, 0.438, 0.312, 0.283] },
  hemlock2: { height: 1.9, thin: -0.038, left: [0.162, 0.428, 0.457, 0.461, 0.461, 0.461, 0.445, 0.354, 0.209], right: [0.273, 0.350, 0.404, 0.420, 0.420, 0.420, 0.346, 0.312, 0.150] },
  cedar: { height: 2.1, thin: -0.058, left: [0.342, 0.430, 0.457, 0.498, 0.498, 0.498, 0.447, 0.402, 0.326], right: [0.227, 0.330, 0.330, 0.354, 0.404, 0.404, 0.355, 0.291, 0.232] },
  cedar2: { height: 2.1, thin: -0.063, left: [0.180, 0.334, 0.348, 0.365, 0.365, 0.348, 0.330, 0.330, 0.117], right: [0.316, 0.375, 0.393, 0.465, 0.465, 0.426, 0.408, 0.369, 0.365] },
  twigs: { height: 2.0, thin: 0.069, left: [0.225, 0.225, 0.320, 0.320, 0.260, 0.277, 0.277, 0.129, 0.047], right: [0.059, 0.318, 0.385, 0.402, 0.436, 0.436, 0.373, 0.336, 0.217] },
  fern: { height: 1.06, thin: -0.044, left: [0.432, 0.492, 0.494, 0.494, 0.469, 0.408, 0.391, 0.369, 0.342], right: [0.422, 0.457, 0.475, 0.484, 0.492, 0.492, 0.492, 0.488, 0.441] },
  maple: { height: 1.6, thin: -0.013, left: [0.318, 0.426, 0.475, 0.475, 0.479, 0.479, 0.375, 0.340, 0.045], right: [0.049, 0.396, 0.479, 0.484, 0.484, 0.451, 0.430, 0.408, 0.184] },
  alder: { height: 1.25, thin: -0.047, left: [0.086, 0.414, 0.482, 0.482, 0.482, 0.457, 0.457, 0.357, 0.291], right: [0.033, 0.221, 0.482, 0.482, 0.453, 0.449, 0.420, 0.361, 0.232] },
  birch: { height: 1.0, thin: -0.028, left: [0.051, 0.172, 0.482, 0.482, 0.432, 0.455, 0.455, 0.391, 0.271], right: [0.025, 0.189, 0.475, 0.479, 0.479, 0.459, 0.459, 0.432, 0.312] },
  willow: { height: 1.1, thin: -0.028, left: [0.049, 0.195, 0.412, 0.422, 0.422, 0.418, 0.418, 0.299, 0.295], right: [0.092, 0.154, 0.188, 0.416, 0.416, 0.348, 0.354, 0.354, 0.213] },
  vine: { height: 1.0, thin: -0.022, left: [0.180, 0.303, 0.408, 0.449, 0.449, 0.438, 0.438, 0.334, 0.143], right: [0.236, 0.467, 0.479, 0.482, 0.482, 0.480, 0.477, 0.469, 0.340] },
  berry: { height: 0.95, thin: -0.031, left: [0.188, 0.363, 0.451, 0.451, 0.439, 0.375, 0.318, 0.314, 0.094], right: [0.256, 0.445, 0.445, 0.432, 0.428, 0.428, 0.414, 0.254, 0.092] },
  salal: { height: 0.62, thin: -0.033, left: [0.139, 0.344, 0.434, 0.434, 0.400, 0.400, 0.391, 0.283, 0.076], right: [0.020, 0.471, 0.471, 0.463, 0.463, 0.443, 0.418, 0.334, 0.031] },
  huckle: { height: 0.8, thin: -0.048, left: [0.121, 0.215, 0.291, 0.291, 0.195, 0.195, 0.133, 0.133, 0.113], right: [0.064, 0.438, 0.463, 0.484, 0.484, 0.398, 0.348, 0.221, 0.098] },
} as const satisfies Record<string, Picture>;
export type PictureName = keyof typeof PICTURES;
export const PICTURE_NAMES = Object.keys(PICTURES) as PictureName[];
