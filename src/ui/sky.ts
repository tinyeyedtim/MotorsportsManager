export const SKY = (y: number) => ['#6fa37a', '#e8853a', '#ff5fa8', '#48b5e8', '#7fb9e6', '#ff7a52', '#3fae6a'][Math.max(0, Math.min(6, Math.floor(y / 10) - 196))];
