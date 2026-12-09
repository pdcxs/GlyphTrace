import { createTheme, type MantineColorsTuple } from "@mantine/core";

const ink: MantineColorsTuple = [
  "#eef2ef",
  "#dde6e0",
  "#bccbc2",
  "#98ada1",
  "#7a9184",
  "#657e70",
  "#526b5e",
  "#3e554a",
  "#2e4338",
  "#1e3128",
];

const cinnabar: MantineColorsTuple = [
  "#fbefeb",
  "#f5ddd6",
  "#edb9ac",
  "#e2917f",
  "#d76e58",
  "#c95840",
  "#b54732",
  "#9b3927",
  "#802e20",
  "#651f15",
];

const paper: MantineColorsTuple = [
  "#fdfbf6",
  "#faf7ef",
  "#f4efe3",
  "#ece4d4",
  "#e2d7c4",
  "#d8cab4",
  "#cdbca2",
  "#beaa8c",
  "#ad9775",
  "#98805f",
];

export const theme = createTheme({
  primaryColor: "ink",
  primaryShade: 8,
  defaultRadius: "md",
  fontFamily:
    '"Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif',
  headings: {
    fontFamily:
      '"Songti SC", "STSong", "Noto Serif SC", "SimSun", "Microsoft YaHei", serif',
    fontWeight: "600",
  },
  colors: { ink, cinnabar, paper },
  components: {
    Button: {
      defaultProps: {
        radius: "xl",
      },
      styles: {
        root: {
          fontWeight: 600,
          letterSpacing: "0.01em",
        },
      },
    },
    ActionIcon: {
      defaultProps: {
        radius: "xl",
      },
    },
    Badge: {
      defaultProps: {
        radius: "sm",
      },
    },
    Paper: {
      defaultProps: {
        radius: "lg",
      },
    },
    SegmentedControl: {
      defaultProps: {
        radius: "xl",
      },
    },
    TextInput: {
      defaultProps: {
        radius: "xl",
      },
    },
    Modal: {
      defaultProps: {
        radius: "lg",
      },
    },
    Progress: {
      defaultProps: {
        radius: "xl",
      },
    },
  },
});
