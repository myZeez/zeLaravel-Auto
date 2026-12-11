<x-layout.public title="Government Portal">
    <x-sections.hero.minimal
        title="Transparent Public Service Portal"
        subtitle="Official information, public services, vision & mission, and latest announcements."
        ctaText="Explore Services"
        ctaHref="#features"
    />
    <x-sections.feature.grid heading="Public Services & Vision" />
    <x-sections.latest-news heading="Official Announcements" :items="$latestArticles ?? []" />
    <x-sections.cta.centered title="Need Public Assistance?" buttonText="Contact Agency" />
</x-layout.public>
