import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * React Native Reusables' `cn`: clsx + tailwind-merge, so a className passed in
 * from a screen overrides the component's default for the same property.
 *
 * tailwind-merge only knows Tailwind's stock scales. Teach it the RELIEFNET
 * type scale and radii (tailwind.config.js) so `text-callout` is merged as a
 * font size, not mistaken for a text colour and dropped next to `text-primary`.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        {
          text: [
            '2xs',
            'caption',
            'label',
            'footnote',
            'body',
            'callout',
            'subhead',
            'headline',
            'title3',
            'title2',
            'title1',
            'display',
          ],
        },
      ],
      'font-family': [
        { font: ['display', 'display-bold', 'regular', 'body', 'heading', 'sans'] },
      ],
      rounded: [{ rounded: ['input', 'field', 'card', 'sheet', 'pill'] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
