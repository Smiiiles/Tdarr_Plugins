/* eslint no-plusplus: ["error", { "allowForLoopAfterthoughts": true }] */
const details = () => ({
  id: 'Tdarr_Plugin_MC93_Migz4CleanSubs',
  Stage: 'Pre-processing',
  Name: 'Migz Clean Subtitle Streams',
  Type: 'Subtitle',
  Operation: 'Transcode',
  Description: 'This plugin keeps only specified language tracks & can tag tracks with an unknown language. \n\n',
  Version: '2.7',
  Tags: 'pre-processing,ffmpeg,subtitle only,configurable',
  Inputs: [{
    name: 'language',
    type: 'string',
    defaultValue: 'eng',
    inputUI: {
      type: 'text',
    },
    tooltip: `Specify language tag/s here for the subtitle tracks you'd like to keep.
                    \\nMust follow ISO-639-2 3 letter format. https://en.wikipedia.org/wiki/List_of_ISO_639-2_codes
               \\nExample:\\n
               eng

               \\nExample:\\n
               eng,jpn`,
  },
  {
    name: 'commentary',
    type: 'boolean',
    defaultValue: false,
    inputUI: {
      type: 'dropdown',
      options: [
        'false',
        'true',
      ],
    },
    tooltip: `Specify if subtitle tracks that contain commentary/description should be removed.
               \\nExample:\\n
               true

               \\nExample:\\n
               false`,
  },
  {
    name: 'sdh',
    type: 'boolean',
    defaultValue: true,
    inputUI: {
      type: 'dropdown',
      options: [
        'true',
        'false',
      ],
    },
    tooltip: `Specify if subtitle tracks tagged as SDH (Subtitles for the Deaf and Hard of hearing) should be removed.
                    \\nOnly applies when the commentary option above is also set to true.
                    \\nSet to false to preserve SDH/accessibility subtitle tracks while still removing commentary.
               \\nExample:\\n
               true

               \\nExample:\\n
               false`,
  },
  {
    name: 'tag_language',
    type: 'string',
    defaultValue: '',
    inputUI: {
      type: 'text',
    },
    tooltip: `Specify a single language for subtitle tracks with no language or unknown language to be tagged with.
                    \\nMust follow ISO-639-2 3 letter format. https://en.wikipedia.org/wiki/List_of_ISO_639-2_codes
                    \\nLeave empty to disable.
               \\nExample:\\n
               eng

               \\nExample:\\n
               por`,
  },
  {
    name: 'tag_language_from_mediainfo',
    type: 'boolean',
    defaultValue: false,
    inputUI: {
      type: 'dropdown',
      options: [
        'false',
        'true',
      ],
    },
    tooltip: `Tag subtitle tracks with no language or unknown language with the language from Tdarr's MediaInfo scan,
                    when it has one. Falls back to tag_language for tracks MediaInfo has no language for.
                    \\nKeep "und" in the language list above, or untagged tracks are removed before they are tagged.
               \\nExample:\\n
               true`,
  },
  ],
});

// ISO 639-1 to ISO 639-2/B, for languages from MediaInfo like "sv" or "pt-BR".
const iso6392 = Object.fromEntries((
  'aa:aar,ab:abk,ae:ave,af:afr,ak:aka,am:amh,an:arg,ar:ara,as:asm,av:ava,ay:aym,az:aze,ba:bak,be:bel,'
  + 'bg:bul,bi:bis,bm:bam,bn:ben,bo:tib,br:bre,bs:bos,ca:cat,ce:che,ch:cha,co:cos,cr:cre,cs:cze,cu:chu,'
  + 'cv:chv,cy:wel,da:dan,de:ger,dv:div,dz:dzo,ee:ewe,el:gre,en:eng,eo:epo,es:spa,et:est,eu:baq,fa:per,'
  + 'ff:ful,fi:fin,fj:fij,fo:fao,fr:fre,fy:fry,ga:gle,gd:gla,gl:glg,gn:grn,gu:guj,gv:glv,ha:hau,he:heb,'
  + 'hi:hin,ho:hmo,hr:hrv,ht:hat,hu:hun,hy:arm,hz:her,ia:ina,id:ind,ie:ile,ig:ibo,ii:iii,ik:ipk,io:ido,'
  + 'is:ice,it:ita,iu:iku,ja:jpn,jv:jav,ka:geo,kg:kon,ki:kik,kj:kua,kk:kaz,kl:kal,km:khm,kn:kan,ko:kor,'
  + 'kr:kau,ks:kas,ku:kur,kv:kom,kw:cor,ky:kir,la:lat,lb:ltz,lg:lug,li:lim,ln:lin,lo:lao,lt:lit,lu:lub,'
  + 'lv:lav,mg:mlg,mh:mah,mi:mao,mk:mac,ml:mal,mn:mon,mr:mar,ms:may,mt:mlt,my:bur,na:nau,nb:nob,nd:nde,'
  + 'ne:nep,ng:ndo,nl:dut,nn:nno,no:nor,nr:nbl,nv:nav,ny:nya,oc:oci,oj:oji,om:orm,or:ori,os:oss,pa:pan,'
  + 'pi:pli,pl:pol,ps:pus,pt:por,qu:que,rm:roh,rn:run,ro:rum,ru:rus,rw:kin,sa:san,sc:srd,sd:snd,se:sme,'
  + 'sg:sag,sh:hbs,si:sin,sk:slo,sl:slv,sm:smo,sn:sna,so:som,sq:alb,sr:srp,ss:ssw,st:sot,su:sun,sv:swe,'
  + 'sw:swa,ta:tam,te:tel,tg:tgk,th:tha,ti:tir,tk:tuk,tl:tgl,tn:tsn,to:ton,tr:tur,ts:tso,tt:tat,tw:twi,'
  + 'ty:tah,ug:uig,uk:ukr,ur:urd,uz:uzb,ve:ven,vi:vie,vo:vol,wa:wln,wo:wol,xh:xho,yi:yid,yo:yor,za:zha,'
  + 'zh:chi,zu:zul'
).split(',').map((pair) => pair.split(':')));

const mediaInfoLanguage = (file, stream) => {
  const tracks = (file.mediaInfo && file.mediaInfo.track) || [];
  const track = tracks.find((t) => String(t.StreamOrder) === String(stream.index));
  const lang = String((track && track.Language) || '').toLowerCase().split('-')[0];
  if (lang.length === 3) return lang;
  return iso6392[lang] || '';
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const plugin = (file, librarySettings, inputs, otherArguments) => {
  const lib = require('../methods/lib')();
  // eslint-disable-next-line @typescript-eslint/no-unused-vars,no-param-reassign
  inputs = lib.loadDefaultValues(inputs, details);
  const response = {
    processFile: false,
    preset: '',
    container: `.${file.container}`,
    handBrakeMode: false,
    FFmpegMode: true,
    reQueueAfter: false,
    infoLog: '',
  };

  // Check if file is a video. If it isn't then exit plugin.
  if (file.fileMedium !== 'video') {
    // eslint-disable-next-line no-console
    console.log('File is not video');
    response.infoLog += '☒File is not video \n';
    response.processFile = false;
    return response;
  }

  // Check if inputs.language has been configured. If it hasn't then exit plugin.
  if (inputs.language === '') {
    response.infoLog
      += '☒Language/s to keep have not been configured, '
      + 'please configure required options. Skipping this plugin.  \n';
    response.processFile = false;
    return response;
  }

  // Set up required variables.
  const language = inputs.language.split(',');
  let ffmpegCommandInsert = '';
  let subtitleIdx = 0;
  let convert = false;

  // Go through each stream in the file.
  for (let i = 0; i < file.ffProbeData.streams.length; i++) {
    // Catch error here incase the language metadata is completely missing.
    try {
      // Check if stream is subtitle
      // AND checks if the tracks language code does not match any of the languages entered in inputs.language.
      if (
        file.ffProbeData.streams[i].codec_type.toLowerCase() === 'subtitle'
        && language.indexOf(
          file.ffProbeData.streams[i].tags.language.toLowerCase(),
        ) === -1
      ) {
        ffmpegCommandInsert += `-map -0:s:${subtitleIdx} `;
        response.infoLog += `☒Subtitle stream 0:s:${subtitleIdx} has unwanted language tag ${file.ffProbeData.streams[
          i
        ].tags.language.toLowerCase()}, removing. \n`;
        convert = true;
      }
    } catch (err) {
      // Error
    }

    // Catch error here incase the title metadata is completely missing.
    try {
      // SDH removal is gated on inputs.sdh so users can keep SDH/accessibility
      // tracks while still stripping commentary/description (issue #883).
      const titleLower = file.ffProbeData.streams[i].tags.title.toLowerCase();
      const isSubtitle = file.ffProbeData.streams[i].codec_type.toLowerCase() === 'subtitle';

      if (inputs.commentary === true && isSubtitle) {
        // Check for stream titles containing "commentary" or "description".
        if (titleLower.includes('commentary') || titleLower.includes('description')) {
          ffmpegCommandInsert += `-map -0:s:${subtitleIdx} `;
          response.infoLog += `☒Subtitle stream 0:s:${subtitleIdx} detected as being descriptive, removing. \n`;
          convert = true;
        } else if (inputs.sdh === true && titleLower.includes('sdh')) {
          // SDH removal opt-out: only strips when sdh input is true.
          ffmpegCommandInsert += `-map -0:s:${subtitleIdx} `;
          response.infoLog += `☒Subtitle stream 0:s:${subtitleIdx} detected as SDH, removing. \n`;
          convert = true;
        }
      }
    } catch (err) {
      // Error
    }

    // Tag subtitle tracks that have no language, "und", or no tags at all
    // (missing tags would make playback show the language as "undefined").
    const stream = file.ffProbeData.streams[i];
    const tagLanguage = String(stream.tags && stream.tags.language !== undefined ? stream.tags.language : 'und');
    if (
      (inputs.tag_language !== '' || inputs.tag_language_from_mediainfo === true)
      && stream.codec_type.toLowerCase() === 'subtitle'
      && tagLanguage.toLowerCase().includes('und')
    ) {
      const newLanguage = (inputs.tag_language_from_mediainfo === true && mediaInfoLanguage(file, stream))
        || inputs.tag_language;
      if (newLanguage !== '') {
        ffmpegCommandInsert += `-metadata:s:s:${subtitleIdx} language=${newLanguage} `;
        response.infoLog
          += `☒Subtitle stream 0:s:${subtitleIdx} has no language, tagging as ${newLanguage}. \n`;
        convert = true;
      }
    }

    // Check if stream type is subtitle and increment subtitleIdx if true.
    if (file.ffProbeData.streams[i].codec_type.toLowerCase() === 'subtitle') {
      subtitleIdx += 1;
    }
  }

  // Convert file if convert variable is set to true.
  if (convert === true) {
    response.processFile = true;
    response.preset = `, -map 0 ${ffmpegCommandInsert} -c copy -max_muxing_queue_size 9999`;
    response.container = `.${file.container}`;
    response.reQueueAfter = true;
  } else {
    response.processFile = false;
    response.infoLog += "☑File doesn't contain subtitle tracks which are unwanted or that require tagging.\n";
  }
  return response;
};
module.exports.details = details;
module.exports.plugin = plugin;
