import { useMemo } from 'react';
import { Style, Avatar } from '@dicebear/core';
import definition from '@dicebear/styles/notionists.json' with { type: 'json' };

const style = new Style(definition);

let seeds = ['Felix', 'Aneka', 'Jade', 'Mia', 'Nala', 'Oscar']
let random = Math.floor(Math.random() * seeds.length)
let avatar = seeds.at(random)


export default function UserAvatar({ seed = avatar }) {
    const avatar = useMemo(() => {
        return new Avatar(style, {
            backgroundColor: [
                "ff5a1f"
            ],
            seed,
            size: 128,
            // ... other options
        }).toDataUri();
    }, [seed]);

    return <img src={avatar} alt="Avatar" className="av" />;
}